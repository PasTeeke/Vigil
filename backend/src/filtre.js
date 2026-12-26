// Ordres Docker permis à Vigil : lire l'état, démarrer, arrêter, redémarrer.
import { pathToFileURL } from "node:url";
import { dockerFilter } from "./docker-filter.js";

const one = "/containers/[A-Za-z0-9][A-Za-z0-9_.-]*";
export const rules = [
  { method: "GET", path: /^\/containers\/json$/ },
  // Les variables d'un conteneur contiennent souvent des mots de passe : Vigil n'en a pas besoin.
  { method: "GET", path: new RegExp(`^${one}/json$`), reply: ({ Id, Name, RestartCount, State }) => ({ Id, Name, RestartCount, State }) },
  { method: "GET", path: new RegExp(`^${one}/stats$`) },
  { method: "GET", path: /^\/system\/df$/ },
  { method: "POST", path: new RegExp(`^${one}/(start|stop|restart)$`) },
];
if (import.meta.url === pathToFileURL(process.argv[1]).href) dockerFilter(rules).listen(2375, () => console.log("Filtre Docker prêt"));
