export interface RaffleStats {
  id: string;
  campaignName: string;
  totalTickets: number; // Límite operativo de la rifa: 100 espacios (números 00 al 99)
  ticketsSold: number;  // Total de espacios vendidos
  ticketPrice: number;  // Precio base en COP
  ticketPriceCOP?: number; // Precio sugerido en Pesos Colombianos (COP)
  ticketPriceUSD?: number; // Campo legado opcional por compatibilidad con respaldos antiguos
  targetRevenue: number; // Total meta financiera calculada en COP
  winningNumber?: number | null; // Número ganador oficial de la campaña (00–99)
}

export interface UpdateRaffleStatsDTO {
  campaignName?: string;
  totalTickets?: number;
  ticketsSold?: number;
  ticketPrice?: number;
  ticketPriceCOP?: number;
  winningNumber?: number | null;
}
