// Every permission decision lives here. Routes must ask; the database trusts nobody.
export const isMod = u => !!u && u.role === 'mod' && !u.banned;
export const isOwner = (u, c) => !!u && !!c && u.id === c.owner;
// Who may fetch a course, any of its versions, its picture or its preview strip.
export function canView(u, c) {
  if (!c) return false; if (isOwner(u, c)) return true; if (c.status !== 'live') return isMod(u) && c.status === 'removed'; if (c.owner_banned) return isMod(u);
  return c.visibility === 'public' || c.visibility === 'unlisted';   // private stays with its owner
}
export const canEdit = (u, c) => isOwner(u, c) && !u.banned && c.status !== 'removed';
export const onBoard = c => c.visibility === 'public' && c.status === 'live' && !c.owner_banned;
export const canReact = (u, c) => !!u && !u.banned && canView(u, c) && c.status === 'live';
export const canComment = (u, c, blocked) => canReact(u, c) && !!c.comments_on && !blocked;
export const canRemoveComment = (u, m, c) => !!u && (u.id === m.user_id || isOwner(u, c) || isMod(u));
