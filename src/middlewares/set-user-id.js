module.exports = (config, { strapi }) => {
  return async (ctx, next) => {
    const authHeader = ctx.request.header.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];

      try {
        const jwtService = strapi.service('plugin::users-permissions.jwt');
        const decoded = await jwtService.verify(token);

        console.log(' JWT decoded:', decoded);

        if (decoded && decoded.id) {
          const user = await strapi.db.query('plugin::users-permissions.user').findOne({
            where: { id: decoded.id },
          });

          if (user) {
            ctx.state.user = user;
            ctx.state.userId = user.id;
            console.log(' Middleware found user:', user.username);
          }
        }
      } catch (err) {
        console.error(' JWT verification failed:', err);
      }
    } else {
      console.log(' No authorization header found');
    }

    await next();
  };
};