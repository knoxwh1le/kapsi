import { openDatabase } from '../server/db.js'

// Local provisioning only. Public registration never accepts role fields.
const id = Number(process.argv[2])
if (!Number.isSafeInteger(id) || id <= 0)
  throw new Error('Укажите ID существующего пользователя root')
const { db, close } = await openDatabase()
try {
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`LOCK TABLE "User" IN SHARE ROW EXCLUSIVE MODE`
    if (await tx.user.count({ where: { isRoot: true, id: { not: id } } }))
      throw new Error('Главный администратор уже назначен')
    const { count } = await tx.user.updateMany({
      where: { id, name: 'root', blocked: false },
      data: { isRoot: true },
    })
    if (!count) throw new Error('Активный пользователь root с этим ID не найден')
  })
  console.log('Главный администратор Kapsi, ID', id)
} finally {
  await close()
}
