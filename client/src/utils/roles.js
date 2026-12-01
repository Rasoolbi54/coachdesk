// Where each role lands after logging in.
export const homePath = (role) => ({ ADMIN: '/admin', TEACHER: '/teacher', PARENT: '/parent' })[role] || '/'
