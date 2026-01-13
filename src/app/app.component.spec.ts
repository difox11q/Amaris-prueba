import { AppComponent } from './app.component';
import { FundsService } from './services/funds.service';
import { of } from 'rxjs';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { TestBed, ComponentFixture } from '@angular/core/testing';

/**
 * Suite de pruebas unitarias para AppComponent
 *
 * Verifica que:
 * - El componente se cree correctamente
 * - El balance se cargue desde el servicio
 * - Al cancelar una suscripción, el balance se resetee a 500000
 */
describe('AppComponent (Unit Tests)', () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;

  // ===== DATOS MOCK PARA PRUEBAS =====
  const fund = { id: 1, name: 'FPV Fund A', balance: 100000 } as any;

  const mockUser = {
    id: 1,
    name: 'John Doe',
    balance: 100000,
    subscriptions: [fund]
  } as any;

  /**
   * Mock del servicio FundsService
   * Reemplaza las llamadas HTTP con Observables sintéticos
   */
  const mockService = {
    getFunds: () => of([fund]),
    getUser: () => of(mockUser),
    getTransactions: () => of([]),
    updateUser: (u: any) => of(u),
    addTransaction: (t: any) => of({ ...t, id: 'tx1' }),
    deleteTransaction: (id: any) => of({})
  } as Partial<FundsService> & any;

  /**
   * Setup antes de cada prueba
   * Configura el TestBed con las dependencias necesarias
   */
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [FormsModule, ReactiveFormsModule],
      providers: [{ provide: FundsService, useValue: mockService }]
    }).compileComponents();
  });

  /**
   * Setup antes de cada prueba
   * Crea la instancia del componente y el fixture
   */
  beforeEach(() => {
    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
  });

  /**
   * Prueba 1: Verificar que el componente se crea
   */
  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  /**
   * Prueba 2: Verificar que el balance se carga desde el servicio
   * Simula la carga asincrónica de datos del usuario
   */
  it('muestra el balance del usuario cargado desde el servicio', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.userBalance).toBe(100000);
  });

  /**
   * Prueba 3: Verificar que al cancelar una suscripción el balance se resetea a 500000
   *
   * Flujo de la prueba:
   * 1. Detecta cambios y espera que terminen las operaciones async
   * 2. Verifica que hay una suscripción disponible
   * 3. Llama al método cancelSubscription()
   * 4. Verifica que el balance sea exactamente 500000
   */
  it('al cancelar suscripción el balance se resetea a 500000', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    // Verificar que hay una suscripción
    expect(component.userSubscriptions.length).toBeGreaterThan(0);

    // Llamar directamente al método de cancelación
    await component.cancelSubscription(fund.id);
    fixture.detectChanges();

    // Verificar que el balance se reseteó a 500000
    expect(component.userBalance).toBe(500000);
  });

  /**
   * Prueba 4: Verificar que el formulario de inversión se inicializa correctamente
   */
  it('debe inicializar el formulario de inversión', () => {
    expect(component.investmentForm).toBeDefined();
    expect(component.investmentForm.get('fundId')).toBeDefined();
    expect(component.investmentForm.get('investmentAmount')).toBeDefined();
  });

  /**
   * Prueba 5: Verificar que el formulario es inválido cuando está vacío
   */
  it('formulario debe ser inválido cuando está vacío', () => {
    expect(component.investmentForm.valid).toBeFalsy();
  });

  /**
   * Prueba 6: Verificar que el formulario es válido con datos correctos
   */
  it('formulario debe ser válido con datos correctos', () => {
    component.investmentForm.patchValue({
      fundId: '1',
      investmentAmount: 50000
    });

    expect(component.investmentForm.valid).toBeTruthy();
  });

  /**
   * Prueba 9: Verificar que no permite invertir un monto menor al mínimo del fondo
   */
  it('no permite invertir monto menor al mínimo del fondo', async () => {
    // Asegurar que los datos asíncronos se carguen (fondos, usuario)
    fixture.detectChanges();
    await fixture.whenStable();

    // El mínimo del fondo mock es 100000
    component.investmentForm.patchValue({
      fundId: '1',
      investmentAmount: 50000
    });

    // Ejecutar el flujo de suscripción
    await component.subscribeToFundWithForm();

    expect(component.errorMessage.toLowerCase()).toContain('al menos');
  });

  /**
   * Prueba 7: Verificar que el formulario rechaza montos inválidos (max 500000)
   */
  it('formulario debe rechazar monto mayor a 500000', () => {
    component.investmentForm.patchValue({
      fundId: '1',
      investmentAmount: 600000
    });

    expect(component.investmentForm.valid).toBeFalsy();
    expect(component.investmentForm.get('investmentAmount')?.hasError('max')).toBeTruthy();
  });

  /**
   * Prueba 8: Verificar que el formulario rechaza montos menores a 1
   */
  it('formulario debe rechazar monto menor a 1', () => {
    component.investmentForm.patchValue({
      fundId: '1',
      investmentAmount: 0
    });

    expect(component.investmentForm.valid).toBeFalsy();
    expect(component.investmentForm.get('investmentAmount')?.hasError('min')).toBeTruthy();
  });
});