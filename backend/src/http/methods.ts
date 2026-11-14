const UUID = '[^/]+';
const ROUTES: Array<{ pattern: RegExp; methods: readonly string[] }> = [
  { pattern: /^\/health$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/auth\/(challenge|callback|logout|institutional)$/, methods: ['POST'] },
  { pattern: /^\/api\/v1\/auth\/me$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/(users|auth)\/names$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/items\/images$/, methods: ['POST'] },
  { pattern: new RegExp(`^/api/v1/items/images/${UUID}$`), methods: ['GET'] },
  { pattern: /^\/api\/v1\/items$/, methods: ['POST'] },
  { pattern: /^\/api\/v1\/items\/my$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/items\/favorites$/, methods: ['GET', 'POST'] },
  { pattern: new RegExp(`^/api/v1/items/${UUID}/favorite$`), methods: ['POST', 'DELETE'] },
  { pattern: new RegExp(`^/api/v1/items/${UUID}$`), methods: ['GET', 'PATCH', 'DELETE'] },
  { pattern: new RegExp(`^/api/v1/items/${UUID}/pause$`), methods: ['DELETE'] },
  { pattern: /^\/api\/v1\/needs$/, methods: ['GET', 'POST'] },
  { pattern: /^\/api\/v1\/needs\/accept-offer$/, methods: ['POST'] },
  { pattern: new RegExp(`^/api/v1/needs/${UUID}$`), methods: ['GET'] },
  { pattern: new RegExp(`^/api/v1/needs/${UUID}/offers$`), methods: ['GET', 'POST'] },
  { pattern: /^\/api\/v1\/search\/(items|needs|categories)$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/valuation\/(calculate|simulate)$/, methods: ['POST'] },
  { pattern: /^\/api\/v1\/internal\/expire$/, methods: ['GET', 'POST'] },
  // Dev 2 Routes (canonical + frontend contract aliases)
  { pattern: /^\/api\/v1\/(wallet|wallets)\/(balance|me)$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/(wallet|wallets)\/(seed|seed-bonus)$/, methods: ['POST'] },
  {
    pattern: /^\/api\/v1\/(escrow|escrows)\/(request|request-item|accept-offer)$/,
    methods: ['POST'],
  },
  { pattern: /^\/api\/v1\/(escrow|escrows)\/my$/, methods: ['GET'] },
  { pattern: new RegExp(`^/api/v1/(escrow|escrows)/${UUID}$`), methods: ['GET'] },
  { pattern: new RegExp(`^/api/v1/(escrow|escrows)/${UUID}/cancel$`), methods: ['POST'] },
  { pattern: /^\/api\/v1\/(coordination|meetings)\/safe-points$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/(coordination|meetings)\/(propose|accept)$/, methods: ['POST'] },
  { pattern: /^\/api\/v1\/(coordination|meetings)\/status$/, methods: ['PATCH'] },
  { pattern: new RegExp(`^/api/v1/(coordination|meetings)/${UUID}/accept$`), methods: ['POST'] },
  {
    pattern: new RegExp(`^/api/v1/(coordination|meetings)/${UUID}/status$`),
    methods: ['PATCH', 'POST'],
  },
  { pattern: new RegExp(`^/api/v1/(coordination|meetings)/${UUID}$`), methods: ['GET'] },
  {
    pattern: /^\/api\/v1\/(verification|qr)\/(checkin|totem-checkin|generate-qr|generate|redeem-qr|redeem|reject-delivery)$/,
    methods: ['POST'],
  },
  { pattern: /^\/api\/v1\/(gamification|impact)\/(me|impact\/me|kiosk|activity)$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/(gamification|impact)\/certificate$/, methods: ['GET', 'POST'] },
  { pattern: /^\/api\/v1\/(gamification|impact)\/rate$/, methods: ['POST'] },
  {
    pattern: /^\/api\/v1\/governance\/(report|reports|ghosting-check|resolve-dispute)$/,
    methods: ['POST'],
  },
  { pattern: new RegExp(`^/api/v1/governance/reports/${UUID}/resolve$`), methods: ['POST'] },
  { pattern: /^\/api\/v1\/governance\/reports\/pending$/, methods: ['GET'] },
  { pattern: /^\/api\/v1\/governance\/claims$/, methods: ['GET', 'POST'] },
  { pattern: new RegExp(`^/api/v1/governance/claims/${UUID}$`), methods: ['GET'] },
];

export function allowedMethods(pathname: string): readonly string[] | undefined {
  const methods = new Set<string>();
  for (const route of ROUTES) {
    if (route.pattern.test(pathname)) {
      for (const method of route.methods) methods.add(method);
    }
  }
  if (methods.size === 0) return undefined;
  return [...methods];
}
