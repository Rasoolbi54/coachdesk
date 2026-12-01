// Where each role lands after logging in.
export const homePath = (role) => ({ ADMIN: '/app/dashboard', TEACHER: '/app/my-batches', PARENT: '/app/parent' })[role] || '/'
