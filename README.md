# WakfuBuilder

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.2.1.

## Development server

To start a local development server, run:

```bash
npm start
```

The start hook copies `sorts_1.91.json.gz` and `sortsLevel.json.gz` from the sibling `Gearfu-resources` repository. In development, Gearfu loads those local files; production builds continue to use the published resources. After editing either source file, run `npm run prestart` to sync it again. Open `http://localhost:4200/` once the server is running.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

The unit tests run with [Vitest](https://vitest.dev/) in headless Chromium. Install the browser once after installing dependencies:

```bash
npx playwright install chromium
```

Run the tests and generate an application-wide coverage report:

```bash
npm test -- --watch=false --coverage
```

The HTML report is available in `coverage/`. The coverage run requires at least 80% of statements and lines across the application; branch and function coverage are also reported. Alternatively, set `CHROME_BIN` to an existing Chrome executable.

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
