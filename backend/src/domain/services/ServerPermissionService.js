export class ServerPermissionService {
  static getOwnerId(server) {
    return String(server?.ownerId?._id ?? server?.ownerId ?? "");
  }

  static getMembershipRole(membership) {
    if (!membership || membership.active === false) {
      return null;
    }

    return membership.role?.value ?? membership.role ?? null;
  }

  static resolveRole({ server, membership, userId }) {
    const ownerId = this.getOwnerId(server);

    if (ownerId && ownerId === String(userId)) {
      return "owner";
    }

    const membershipRole = this.getMembershipRole(membership);

    if (membershipRole === "owner") {
      return "owner";
    }

    if (membershipRole === "admin") {
      return "admin";
    }

    return membershipRole ?? "member";
  }

  static canManageServer({ server, membership, userId }) {
    const role = this.resolveRole({ server, membership, userId });
    return role === "owner" || role === "admin";
  }

  static isServerCreator({ server, userId }) {
    const ownerId = this.getOwnerId(server);
    return Boolean(ownerId) && ownerId === String(userId);
  }
}
