# @useangela/nestjs

NestJS module for [**angela**](https://github.com/useangela/angela-node) — _reconciliation-as-you-code_. Register once and inject the core [`@useangela/node`](https://github.com/useangela/angela-node) client anywhere via Nest DI.

## Install

```bash
npm install @useangela/node @useangela/nestjs
```

## Usage

Register at the root:

```ts
import { Module } from "@nestjs/common";
import { AngelaModule } from "@useangela/nestjs";

@Module({
  imports: [AngelaModule.forRoot({ apiKey: process.env.ANGELA_KEY })],
})
export class AppModule {}
```

Inject the client in any provider:

```ts
import { Injectable } from "@nestjs/common";
import { AngelaClient } from "@useangela/node";

@Injectable()
export class BillingService {
  constructor(private readonly fi: AngelaClient) {}

  onCharge(orderId: string, chargeId: string, minor: number) {
    this.fi.processor.record({
      type: "payment", source: "stripe", reference: orderId,
      external_id: chargeId, amount: { minor, currency: "usd" },
    });
  }

  onLedgerPosting(orderId: string, entryId: string, minor: number) {
    this.fi.ledger.record({
      type: "payment", reference: orderId, external_id: entryId,
      amount: { minor, currency: "usd" },
    });
  }
}
```

The module is `global`, so you only import it once. Use the `AngelaClient` class as the injection token (or the exported `ANGELA_CLIENT` token).

## License

[MIT](./LICENSE) © angela
