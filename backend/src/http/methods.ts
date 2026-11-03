// Public method policy. Dev 1 and Dev 2 endpoints.
export function allowedMethods(path: string): string[] | undefined {
  const policies: Array<[RegExp, string[]]> = [
    [/^\/health$/, ['GET']],
    [/^\/api\/v1\/auth\/(challenge|callback|logout)$/, ['POST']],
    [/^\/api\/v1\/auth\/me$/, ['GET']],
    [/^\/api\/v1\/items\/images$/, ['POST']],
    [/^\/api\/v1\/items\/images\/[^/]+$/, ['GET']],
    [/^\/api\/v1\/items$/, ['POST']],
    [/^\/api\/v1\/items\/[^/]+\/pause$/, ['DELETE']],
    [/^\/api\/v1\/items\/[^/]+$/, ['GET', 'PATCH']],
    [/^\/api\/v1\/needs$/, ['GET', 'POST']],
    [/^\/api\/v1\/needs\/accept-offer$/, ['POST']],
    [/^\/api\/v1\/needs\/[^/]+\/offers$/, ['GET', 'POST']],
    [/^\/api\/v1\/needs\/[^/]+$/, ['GET']],
    [/^\/api\/v1\/search\/(items|needs|categories)$/, ['GET']],
    [/^\/api\/v1\/valuation\/(calculate|simulate)$/, ['POST']],
    [/^\/api\/v1\/internal\/expire$/, ['GET', 'POST']],

    // Dev 2: M6 Wallet
    [/^\/api\/v1\/(wallets|wallet)\/me$/, ['GET']],
    [/^\/api\/v1\/(wallets|wallet)\/seed$/, ['POST']],

    // Dev 2: M7 Escrow & FIFO
    [/^\/api\/v1\/(escrows|escrow)\/request$/, ['POST']],
    [/^\/api\/v1\/(escrows|escrow)\/accept-offer$/, ['POST']],
    [/^\/api\/v1\/(escrows|escrow)\/[^/]+\/cancel$/, ['POST']],
    [/^\/api\/v1\/(escrows|escrow)\/[^/]+$/, ['GET']],

    // Dev 2: M8 Safe Point Coordination
    [/^\/api\/v1\/(coordination|meetings)\/safe-points$/, ['GET']],
    [/^\/api\/v1\/(coordination|meetings)\/propose$/, ['POST']],
    [/^\/api\/v1\/(coordination|meetings)\/accept$/, ['POST']],
    [/^\/api\/v1\/(coordination|meetings)\/status$/, ['POST']],
    [/^\/api\/v1\/(coordination|meetings)\/[^/]+$/, ['GET']],

    // Dev 2: M9 Verification
    [/^\/api\/v1\/(verification|qr)\/totem-checkin$/, ['POST']],
    [/^\/api\/v1\/(verification|qr)\/(generate-qr|generate)$/, ['POST']],
    [/^\/api\/v1\/(verification|qr)\/(redeem-qr|redeem)$/, ['POST']],
    [/^\/api\/v1\/(verification|qr)\/reject-physical$/, ['POST']],

    // Dev 2: M10 Gamification & ACV
    [/^\/api\/v1\/(gamification|impact)\/impact\/me$/, ['GET']],
    [/^\/api\/v1\/(gamification|impact)\/me$/, ['GET']],
    [/^\/api\/v1\/(gamification|impact)\/kiosk$/, ['GET']],
    [/^\/api\/v1\/(gamification|impact)\/certificate$/, ['GET']],

    // Dev 2: M11 Governance & Disputes
    [/^\/api\/v1\/governance\/reports$/, ['POST']],
    [/^\/api\/v1\/governance\/ghosting-check$/, ['POST']],
    [/^\/api\/v1\/governance\/reports\/pending$/, ['GET']],
    [/^\/api\/v1\/governance\/reports\/[^/]+\/resolve$/, ['POST']],
  ];
  return policies.find(([pattern]) => pattern.test(path))?.[1];
}
