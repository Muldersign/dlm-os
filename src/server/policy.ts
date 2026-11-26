/**
 * Centrale rechtencontrole (USER-ROLES §4). Standaard: weigeren.
 * Wordt aangeroepen in elke service vóór lezen of schrijven.
 */
export type Actor = {
  employeeId: string;
  userId: string;
  name: string;
  initials: string;
  roles: ("beheerder" | "management" | "medewerker")[];
  isManagement: boolean;
  isAdmin: boolean;
};

export type ClientRelation = { isProjectManager: boolean; isTeamMember: boolean };

export type Permission =
  | { action: "client.view" }
  | { action: "client.create" }
  | { action: "client.edit"; rel: ClientRelation }
  | { action: "client.changeProjectManager" }
  | { action: "client.editTeam"; rel: ClientRelation }
  | { action: "workItem.create" }
  | { action: "workItem.edit"; isParty: boolean }
  | { action: "workLog.create" }
  | { action: "workLog.delete"; isOwner: boolean }
  | { action: "communication.create" }
  | { action: "finance.view" }
  | { action: "settings.manage" }
  | { action: "employees.manage" }
  | { action: "audit.view"; rel?: ClientRelation };

export function can(actor: Actor, p: Permission): boolean {
  switch (p.action) {
    // Operationele klantinformatie is voor iedereen zichtbaar (vervanging mogelijk).
    case "client.view":
    case "workItem.create":
    case "workLog.create":
    case "communication.create":
      return true;
    case "client.create":
      return true;
    case "client.edit":
      return actor.isManagement || p.rel.isProjectManager || p.rel.isTeamMember;
    case "client.editTeam":
      return actor.isManagement || p.rel.isProjectManager;
    case "client.changeProjectManager":
      return actor.isManagement;
    case "workItem.edit":
      return actor.isManagement || p.isParty;
    case "workLog.delete":
      return actor.isManagement || p.isOwner;
    case "finance.view":
    case "settings.manage":
    case "employees.manage":
      return actor.isManagement;
    case "audit.view":
      return actor.isManagement || !!p.rel?.isProjectManager;
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Je hebt geen rechten voor deze actie.") {
    super(message);
  }
}

export function assertCan(actor: Actor, p: Permission) {
  if (!can(actor, p)) throw new ForbiddenError();
}
