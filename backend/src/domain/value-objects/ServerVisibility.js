import { ValidationError } from "../errors/AppError.js";

const ALLOWED = ["public", "private"];

export class ServerVisibility {
  constructor(value) {
    this.value = value;
  }

  static create(raw = "public") {
    const value = String(raw ?? "public").trim().toLowerCase();

    if (!ALLOWED.includes(value)) {
      throw new ValidationError("La visibilidad debe ser pública o privada.");
    }

    return new ServerVisibility(value);
  }

  static public() {
    return new ServerVisibility("public");
  }

  static private() {
    return new ServerVisibility("private");
  }

  get isPublic() {
    return this.value === "public";
  }

  get isPrivate() {
    return this.value === "private";
  }

  toString() {
    return this.value;
  }
}
