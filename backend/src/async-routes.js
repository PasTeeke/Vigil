// Express 4 ignore les promesses rejetées : sans ceci, une erreur dans une route async
// arrête tout le serveur. Avec ceci, elle suit le chemin normal et donne une réponse d'erreur.
import Layer from "express/lib/router/layer.js";

Layer.prototype.handle_request = function (req, res, next) {
  if (this.handle.length > 3) return next();
  try { Promise.resolve(this.handle(req, res, next)).catch(next); }
  catch (err) { next(err); }
};
