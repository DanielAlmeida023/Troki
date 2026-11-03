export enum BadgeId {
  NOVATO = "NOVATO",
  EXPLORADOR_CIRCULAR = "EXPLORADOR_CIRCULAR",
  DEFENSOR_CAMPUS = "DEFENSOR_CAMPUS",
  HEROE_TROKI = "HEROE_TROKI",
  MENTOR_CACHIMBO = "MENTOR_CACHIMBO",
}

export interface Badge {
  id: BadgeId;
  name: string;
  description: string;
  icon: string;
  awardedAt: string;
}

export const BADGE_DEFINITIONS: Record<BadgeId, { name: string; description: string; icon: string }> = {
  [BadgeId.NOVATO]: {
    name: "Novato Sostenible",
    description: "Completaste tu primer intercambio en la plataforma Troki.",
    icon: "seedling",
  },
  [BadgeId.EXPLORADOR_CIRCULAR]: {
    name: "Explorador Circular",
    description: "Completaste 5 intercambios exitosos reutilizando material universitario.",
    icon: "recycle",
  },
  [BadgeId.DEFENSOR_CAMPUS]: {
    name: "Defensor del Campus",
    description: "Completaste 15 intercambios promoviendo el campus verde.",
    icon: "shield-leaf",
  },
  [BadgeId.HEROE_TROKI]: {
    name: "Héroe Troki",
    description: "Alcanzaste 30 intercambios universitarios en economía circular.",
    icon: "award-star",
  },
  [BadgeId.MENTOR_CACHIMBO]: {
    name: "Mentor Cachimbo",
    description: "Apoyaste solidariamente a 3 estudiantes cachimbos en su inserción al campus.",
    icon: "graduation-cap",
  },
};
