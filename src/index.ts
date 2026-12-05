import type { DynamicModule, Provider } from "@nestjs/common";
import { AngelaClient, type AngelaConfig } from "@useangela/node";

/** Injection token if you prefer a token over the class. */
export const ANGELA_CLIENT = "ANGELA_CLIENT";

/** Internal: the provider that drains the client on application shutdown. */
const ANGELA_SHUTDOWN = "ANGELA_SHUTDOWN";

/**
 * NestJS module. Register once at the root:
 *
 * ```ts
 * @Module({ imports: [AngelaModule.forRoot({ apiKey: process.env.ANGELA_KEY })] })
 * export class AppModule {}
 * ```
 *
 * Then inject the client anywhere:
 *
 * ```ts
 * constructor(private readonly fi: AngelaClient) {}
 * ```
 *
 * Call `app.enableShutdownHooks()` in `main.ts` so queued money events are
 * drained on SIGTERM rather than dropped — see `onApplicationShutdown` below.
 *
 * Decorator-free (returns a global DynamicModule), so it needs no reflect-metadata setup.
 */
export class AngelaModule {
  static forRoot(config: AngelaConfig): DynamicModule {
    // Built lazily by Nest at bootstrap rather than here at module-definition
    // time: the client starts a flush interval and registers process listeners
    // in its constructor, so eagerly constructing it would do that even for a
    // module that is only ever imported (a test, a CLI, a config dump) and
    // never bootstrapped — and once per `forRoot()` call, which stacks up
    // process listeners. It also means a bad config throws at bootstrap, where
    // Nest can report it, instead of at import time.
    const providers: Provider[] = [
      { provide: AngelaClient, useFactory: () => new AngelaClient(config) },
      // useExisting, not a second factory: both must resolve to the SAME client,
      // otherwise every event is captured twice — once per client instance.
      { provide: ANGELA_CLIENT, useExisting: AngelaClient },
      {
        provide: ANGELA_SHUTDOWN,
        // A plain value provider carrying a lifecycle hook — Nest calls hooks on
        // any provider instance that has them, which keeps this decorator-free.
        useFactory: (client: AngelaClient) => ({
          // Nest awaits this, so the final batch actually lands before the
          // process exits. The SDK's own SIGTERM handler is a fire-and-forget
          // flush and only covers signals — not `app.close()`.
          onApplicationShutdown: () => client.shutdown(),
        }),
        inject: [AngelaClient],
      },
    ];

    return {
      module: AngelaModule,
      global: true,
      providers,
      exports: [AngelaClient, ANGELA_CLIENT],
    };
  }
}

export { AngelaClient } from "@useangela/node";
