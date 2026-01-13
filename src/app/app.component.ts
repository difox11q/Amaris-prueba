import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { FundsService, Fund, Transaction } from './services/funds.service';

/**
 * AppComponent - Componente principal de la aplicación de gestión de fondos
 *
 * Responsabilidades:
 * - Gestionar el balance del usuario y suscripciones a fondos
 * - Cargar datos iniciales desde la API (fondos, usuario, historial)
 * - Manejar operaciones de suscripción/cancelación de fondos
 * - Limpiar historial de transacciones
 * - Mostrar mensajes de error y éxito al usuario
 */
@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  // ===== DATOS DEL USUARIO Y FONDOS =====
  funds: Fund[] = [];
  userSubscriptions: Fund[] = [];
  userBalance: number = 0;
  transactionHistory: Transaction[] = [];

  // ===== FORMULARIOS REACTIVOS =====
  investmentForm!: FormGroup;

  // ===== ESTADOS DE CARGA =====
  isLoading: boolean = false;
  isLoadingFunds: boolean = false;
  isLoadingUser: boolean = false;
  isLoadingTransactions: boolean = false;

  // ===== ESTADOS DE UI =====
  errorMessage: string = '';
  selectedNotificationMethod: string = 'Email';

  // ===== OPCIONES DISPONIBLES =====
  notificationMethods = ['Email', 'SMS'];

  /**
   * Constructor inyecta el servicio de fondos y FormBuilder
   * @param fundsService - Servicio para comunicación con la API
   * @param formBuilder - Constructor de formularios reactivos
   */
  constructor(private fundsService: FundsService, private formBuilder: FormBuilder) {
    this.initializeForm();
  }

  /**
   * Hook del ciclo de vida: inicializa el componente
   * Carga todos los datos iniciales desde la API
   */
  ngOnInit(): void {
    this.loadInitialData();
  }

  /**
   * Inicializa el formulario reactivo para inversiones
   *
   * Campos validados:
   * - fundId: Requerido, debe ser un número válido
   * - investmentAmount: Requerido, mínimo 1, máximo 500000
   *
   * @private
   */
  private initializeForm(): void {
    this.investmentForm = this.formBuilder.group({
      fundId: ['', [Validators.required]],
      investmentAmount: [
        '',
        [Validators.required, Validators.min(1), Validators.max(500000)]
      ]
    });
  }

  /**
   * Carga todos los datos iniciales de forma paralela
   * Agrupa 3 peticiones asincrónicas (fondos, usuario, transacciones)
   * y las ejecuta en paralelo para optimizar rendimiento
   */
  private loadInitialData(): void {
    this.isLoading = true;
    this.errorMessage = '';

    Promise.all([
      this.loadFunds(),
      this.loadUserData(),
      this.loadTransactionHistory()
    ]).finally(() => {
      this.isLoading = false;
    });
  }

  /**
   * Carga la lista de fondos disponibles desde la API
   * @private
   */
  private async loadFunds(): Promise<void> {
    this.isLoadingFunds = true;
    try {
      const funds = await this.fundsService.getFunds().toPromise();
      this.funds = funds || [];
    } catch (error) {
      this.handleError('Failed to load funds', error);
    } finally {
      this.isLoadingFunds = false;
    }
  }

  /**
   * Carga los datos del usuario (balance y suscripciones)
   * @private
   */
  private async loadUserData(): Promise<void> {
    this.isLoadingUser = true;
    try {
      const user = await this.fundsService.getUser().toPromise();
      if (user) {
        this.userBalance = user.balance;
        this.userSubscriptions = user.subscriptions || [];
      }
    } catch (error) {
      this.handleError('Failed to load user data', error);
    } finally {
      this.isLoadingUser = false;
    }
  }

  /**
   * Carga el historial de transacciones desde la API
   * @private
   */
  private async loadTransactionHistory(): Promise<void> {
    this.isLoadingTransactions = true;
    try {
      const transactions = await this.fundsService.getTransactions().toPromise();
      this.transactionHistory = transactions || [];
    } catch (error) {
      this.handleError('Failed to load transaction history', error);
    } finally {
      this.isLoadingTransactions = false;
    }
  }

  /**
   * Suscribe el usuario a un fondo con validaciones de formulario
   *
   * Flujo:
   * 1. Valida que el formulario sea válido
   * 2. Busca el fondo seleccionado
   * 3. Valida que el usuario tenga balance suficiente
   * 4. Actualiza el estado local optimistamente
   * 5. Realiza la petición al servidor
   * 6. Registra la transacción
   * 7. Si hay error, revierte los cambios
   */
  async subscribeToFundWithForm(): Promise<void> {
    if (!this.investmentForm.valid) {
      this.showError('Por favor completa todos los campos requeridos correctamente.');
      return;
    }

    const fundIdRaw = this.investmentForm.get('fundId')?.value;
    if (!fundIdRaw) {
      this.showError('Por favor seleccione un fondo.');
      return;
    }

    const fundId = Number(fundIdRaw);
    if (isNaN(fundId)) {
      this.showError('Por favor seleccione un fondo válido.');
      return;
    }

    const investmentAmount = this.investmentForm.get('investmentAmount')?.value;

    // Si por alguna razón la lista de fondos está vacía, recargarla antes de continuar
    if (!this.funds || this.funds.length === 0) {
      await this.loadFunds();
    }

    const fund = this.funds.find(f => f.id === fundId);
    if (!fund) {
      this.showError('Fondo no encontrado o no cargado aún. Por favor intenta de nuevo.');
      return;
    }

    if (this.userBalance < investmentAmount) {
      const need = investmentAmount - this.userBalance;
      this.showError(`Saldo insuficiente. Necesitas ${this.formatCurrency(need)} más.`);
      return;
    }

    // Validación: el monto debe ser al menos el mínimo del fondo
    if (investmentAmount < fund.balance) {
      this.showError(`El monto a invertir debe ser al menos ${this.formatCurrency(fund.balance)} para ${fund.name}.`);
      return;
    }
    // Actualización optimista
    this.userBalance -= investmentAmount;
    this.userSubscriptions.push(fund);

    try {
      await this.fundsService.updateUser({
        id: 1,
        name: 'John Doe',
        balance: this.userBalance,
        subscriptions: this.userSubscriptions
      }).toPromise();

      const transaction: Transaction = {
        date: new Date(),
        fundName: fund.name,
        amount: investmentAmount,
        status: 'Subscription',
        notificationMethod: this.selectedNotificationMethod
      };

      await this.fundsService.addTransaction(transaction).toPromise();
      this.transactionHistory.unshift(transaction);

      this.investmentForm.reset();
      this.showSuccess(`Inversión exitosa de ${this.formatCurrency(investmentAmount)} en ${fund.name}.`);
    } catch (error) {
      this.userBalance += investmentAmount;
      this.userSubscriptions = this.userSubscriptions.filter(f => f.id !== fundId);
      this.handleError('Error al completar la inversión', error);
    }
  }

  /**
   * Suscribe el usuario a un fondo (acción desde la lista de fondos)
   * Mantiene comportamiento optimista similar a `subscribeToFundWithForm`.
   * @param fundId - ID del fondo
   */
  async subscribeToFund(fundId: number): Promise<void> {
    console.log('Subscribe button clicked for fund:', fundId);
    const fund = this.funds.find(f => f.id === fundId);
    if (!fund) {
      this.showError('Fondo no encontrado.');
      return;
    }

    if (!this.checkBalance(fund.balance)) {
      this.showError('Saldo insuficiente para suscribirse a este fondo.');
      return;
    }

    // Actualización optimista
    this.userBalance -= fund.balance;
    this.userSubscriptions.push(fund);

    try {
      await this.fundsService.updateUser({
        id: 1,
        name: 'John Doe',
        balance: this.userBalance,
        subscriptions: this.userSubscriptions
      }).toPromise();

      const transaction: Transaction = {
        date: new Date(),
        fundName: fund.name,
        amount: fund.balance,
        status: 'Subscription',
        notificationMethod: this.selectedNotificationMethod
      };

      await this.fundsService.addTransaction(transaction).toPromise();
      this.transactionHistory.unshift(transaction);

      this.showSuccess(`Subscribed to ${fund.name}.`);
    } catch (error) {
      // Revertir cambios locales si falla
      this.userBalance += fund.balance;
      this.userSubscriptions = this.userSubscriptions.filter(f => f.id !== fundId);
      this.handleError('Failed to subscribe to fund', error);
    }
  }

  /**
   * Cancela la suscripción a un fondo
   *
   * Comportamiento especial:
   * - Al cancelar, el balance se RESETEA a 500000 (por requisito de negocio)
   * - No simplemente suma el dinero del fondo cancelado
   *
   * @param fundId - ID del fondo a cancelar
   */
  async cancelSubscription(fundId: number): Promise<void> {
    console.log('Cancel button clicked for fund:', fundId);
    const fund = this.userSubscriptions.find(f => f.id === fundId);
    if (!fund) {
      this.showError('Suscripción no encontrada');
      return;
    }

    // Guarda el balance anterior por si hay que revertir
    const prevBalance = this.userBalance;

    // Regla de negocio: al cancelar, resetear el balance a 500000
    this.userBalance = 500000;
    this.userSubscriptions = this.userSubscriptions.filter(f => f.id !== fundId);

    try {
      // Actualizar servidor
      await this.fundsService.updateUser({
        id: 1,
        name: 'John Doe',
        balance: this.userBalance,
        subscriptions: this.userSubscriptions
      }).toPromise();

      // Registrar transacción de cancelación
      const transaction: Transaction = {
        date: new Date(),
        fundName: fund.name,
        amount: fund.balance,
        status: 'Cancellation'
      };

      await this.fundsService.addTransaction(transaction).toPromise();
      this.transactionHistory.unshift(transaction);

      this.showSuccess(`Suscripción a ${fund.name} cancelada con éxito.`);
    } catch (error) {
      // Revertir balance anterior si falla
      this.userBalance = prevBalance;
      this.userSubscriptions.push(fund);
      this.handleError('Error al cancelar la suscripción', error);
    }
  }

  /**
   * Limpia el historial completo de transacciones
   *
   * Proceso:
   * 1. Pide confirmación al usuario (es irreversible)
   * 2. Obtiene todas las transacciones del servidor
   * 3. Las borra una por una en el servidor
   * 4. Limpia la lista local
   * 5. Muestra confirmación de éxito al usuario
   */
  async clearTransactionHistory(): Promise<void> {
    if (!confirm('¿Borrar todo el historial de transacciones? Esta acción no se puede deshacer.')) {
      return;
    }

    this.isLoadingTransactions = true;
    try {
      const transactions = await this.fundsService.getTransactions().toPromise();
      if (transactions && transactions.length) {
        // Eliminar cada transacción del servidor
        for (const tx of transactions) {
          if (tx.id !== undefined && tx.id !== null) {
            // eslint-disable-next-line no-await-in-loop
            await this.fundsService.deleteTransaction(tx.id).toPromise();
          }
        }
      }

      // Limpiar copia local
      this.transactionHistory = [];
      this.showSuccess('Historial de transacciones eliminado.');
    } catch (error) {
      this.handleError('Error al limpiar el historial de transacciones', error);
    } finally {
      this.isLoadingTransactions = false;
    }
  }

  /**
   * Valida si el usuario tiene balance suficiente
   * @param requiredAmount - Monto requerido para la transacción
   * @returns true si tiene balance suficiente, false en caso contrario
   */
  checkBalance(requiredAmount: number): boolean {
    return this.userBalance >= requiredAmount;
  }

  /**
   * Manejador centralizado de errores
   * @param message - Mensaje de error a mostrar
   * @param error - Objeto de error opcional para logging
   * @private
   */
  private handleError(message: string, error?: any): void {
    console.error(message, error);
    // Mostrar mensaje en español si corresponde
    this.showError(message);
  }

  /**
   * Muestra un mensaje de error al usuario
   * Se auto-limpia después de 5 segundos
   * @param message - Mensaje de error
   * @private
   */
  private showError(message: string): void {
    this.errorMessage = message;
    setTimeout(() => {
      if (this.errorMessage === message) {
        this.errorMessage = '';
      }
    }, 5000);
  }

  /**
   * Muestra un mensaje de éxito al usuario
   * Se auto-limpia después de 3 segundos
   * @param message - Mensaje de éxito
   * @private
   */
  private showSuccess(message: string): void {
    this.errorMessage = message;
    setTimeout(() => {
      if (this.errorMessage === message) {
        this.errorMessage = '';
      }
    }, 3000);
  }

  /**
   * Formatea un número a moneda COP (sin decimales)
   * @param amount - Monto a formatear
   */
  private formatCurrency(amount: number): string {
    try {
      return new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(amount);
    } catch (e) {
      return `COP ${amount}`;
    }
  }

  /**
   * Selecciona el método de notificación preferido del usuario
   * @param method - Método seleccionado ('Email', 'SMS', 'Push Notification')
   */
  selectNotificationMethod(method: string): void {
    this.selectedNotificationMethod = method;
  }

  /**
   * Agrega un nuevo fondo (desde el formulario de administración)
   * @param payload - objeto con datos del fondo
   */
  async addFund(payload: { name: string; balance: number; description?: string; risk?: string; return?: string; }): Promise<void> {
    try {
      const newFund = await this.fundsService.addFund({
        id: 0,
        name: payload.name,
        balance: payload.balance,
        description: payload.description || '',
        risk: payload.risk || 'Medium',
        return: payload.return || 'N/A'
      } as Fund).toPromise();

      // json-server asigna id; recargar lista
      await this.loadFunds();
      this.showSuccess(`Fondo ${newFund.name} agregado.`);
    } catch (error) {
      this.handleError('Error al agregar fondo', error);
    }
  }

  /**
   * Elimina un fondo de la lista disponible
   * @param fundId - ID del fondo a eliminar
   */
  async removeFund(fundId: number): Promise<void> {
    if (!confirm('¿Eliminar este fondo?')) return;
    try {
      await this.fundsService.deleteFund(fundId).toPromise();
      this.funds = this.funds.filter(f => f.id !== fundId);
      this.showSuccess('Fondo eliminado.');
    } catch (error) {
      this.handleError('Error al eliminar fondo', error);
    }
  }
}