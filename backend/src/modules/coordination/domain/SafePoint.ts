export interface SafePoint {
  id: string;
  name: string;
  zone: string;
  latitude: number;
  longitude: number;
  totemQrStaticSecret: string;
}

export const PUCP_SAFE_POINTS: SafePoint[] = [
  {
    id: "SP-BIB-CENTRAL",
    name: "Biblioteca Central - Hall de Ingreso",
    zone: "Zona Central",
    latitude: -12.0694,
    longitude: -77.0801,
    totemQrStaticSecret: "TOTEM_SECRET_BIB_CENTRAL_2026",
  },
  {
    id: "SP-MAC-EXT",
    name: "Complejo Mac Gregor - Explanada Principal",
    zone: "Zona Sur",
    latitude: -12.0712,
    longitude: -77.0815,
    totemQrStaticSecret: "TOTEM_SECRET_MAC_GREGOR_2026",
  },
  {
    id: "SP-TINKUY-CAF",
    name: "Tinkuy - Patio de Comidas Central",
    zone: "Zona Central",
    latitude: -12.0688,
    longitude: -77.0792,
    totemQrStaticSecret: "TOTEM_SECRET_TINKUY_2026",
  },
  {
    id: "SP-CIA-LOBBY",
    name: "Complejo de Innovación Académica (CIA) - Lobby",
    zone: "Zona Norte",
    latitude: -12.0698,
    longitude: -77.0788,
    totemQrStaticSecret: "TOTEM_SECRET_CIA_2026",
  },
  {
    id: "SP-PAB-Z",
    name: "Pabellón Z (EEGGCC) - Entrada Principal",
    zone: "Zona Ciencias",
    latitude: -12.0705,
    longitude: -77.0796,
    totemQrStaticSecret: "TOTEM_SECRET_PAB_Z_2026",
  },
];
