module.exports = {
  // jalan tiap hari jam 00:00
  '0 0 * * *': async ({ strapi }) => {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const deleted = await strapi.db.query('api::activity.activity').deleteMany({
      where: {
        date: { $lt: oneWeekAgo },
      },
    });

    console.log(`🧹 ${deleted.count} aktivitas lama dihapus (lebih dari 7 hari).`);
  },
};
