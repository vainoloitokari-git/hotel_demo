export function hasStaffAccess(account) {
  return account !== null && account !== undefined
}

export function presentAccount(account) {
  return {
    ...account,
    canAccessStaff: hasStaffAccess(account),
  }
}
