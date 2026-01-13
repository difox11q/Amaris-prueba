E2E (Playwright) quickstart

Prerequisitos:
- Node.js y npm instalados
- La app y el mock API deben estar corriendo localmente

Pasos rápidos:

1) Instalar Playwright y dependencias de test (una sola vez):

```bash
npm install -D @playwright/test
npx playwright install
```

2) Levantar la API mock (json-server):

```bash
npm run api
```

3) Arrancar la aplicación Angular (en otra terminal):

```bash
npm start
```

4) Ejecutar los tests e2e:

```bash
npm run e2e
```

Notas:
- El test usa `http://localhost:4200` como `baseURL` (puedes cambiarlo en `e2e/playwright.config.ts`).
- El test intentará suscribirse usando el formulario reactivo si está presente, o hará click en el primer botón "Suscribirse".
