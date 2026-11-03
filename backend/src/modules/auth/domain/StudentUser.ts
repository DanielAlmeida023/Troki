export enum StudentCategory {
  CACHIMBO = "CACHIMBO",
  REGULAR = "REGULAR",
}

export interface StudentUserProps {
  id: string;
  email: string;
  fullName: string;
  category: StudentCategory;
  admissionYear?: number;
  phone?: string;
  createdAt: string;
}

export class StudentUser {
  public readonly id: string;
  public readonly email: string;
  public readonly fullName: string;
  public readonly category: StudentCategory;
  public readonly admissionYear?: number;
  public phone?: string;
  public readonly createdAt: string;

  constructor(props: StudentUserProps) {
    this.id = props.id;
    this.email = props.email;
    this.fullName = props.fullName;
    this.category = props.category;
    this.admissionYear = props.admissionYear;
    this.phone = props.phone;
    this.createdAt = props.createdAt;
  }

  /**
   * Determina la categoría del estudiante a partir del formato de correo PUCP:
   * Si el correo tiene el formato original con código de 8 dígitos (ej: 20261234@pucp.edu.pe),
   * se extraen los primeros 4 dígitos como año de ingreso. Si coincide con el año actual, es CACHIMBO.
   * Si el usuario modificó su correo a nombre.apellido@pucp.edu.pe, recibe categoría REGULAR por defecto.
   */
  public static evaluateCategoryFromEmail(email: string, currentYear = 2026): {
    category: StudentCategory;
    admissionYear?: number;
  } {
    const codeMatch = email.match(/^(\d{4})\d{4}@pucp\.edu\.pe$/i);
    if (codeMatch) {
      const admissionYear = parseInt(codeMatch[1]!, 10);
      const isCachimbo = admissionYear === currentYear;
      return {
        category: isCachimbo ? StudentCategory.CACHIMBO : StudentCategory.REGULAR,
        admissionYear,
      };
    }

    return {
      category: StudentCategory.REGULAR,
      admissionYear: undefined,
    };
  }
}
