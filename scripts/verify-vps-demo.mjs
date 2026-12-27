import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// Accept only the demo topology. Do not echo rendered values, even on errors.
export function verifyDemo(c) {
  const requireValid = (ok) => {
    if (!ok) throw new Error("demo isolation");
  };
  requireValid(/^winter54-demo(?:-[a-z0-9]+)?$/.test(c.name));
  const networks = {
    web: ["backend", "edge"],
    api: ["backend", "data"],
    db: ["data"],
    mail: ["data"],
  };
  requireValid(Object.keys(c.services).length === 4);
  for (const [key, names] of Object.entries(networks)) {
    const service = c.services[key];
    requireValid(
      service && Object.keys(service.networks).sort().join() === names.join(),
    );
    requireValid(
      !service.privileged &&
        !service.network_mode &&
        !service.container_name &&
        !service.pid &&
        !service.volumes_from,
    );
    if (key !== "web") requireValid(!service.ports?.length);
  }
  const { ports } = c.services.web;
  requireValid(ports?.length === 1);
  const p = ports[0];
  requireValid(
    p.host_ip === "127.0.0.1" &&
      p.protocol === "tcp" &&
      p.target === 8080 &&
      Number(p.published) >= 1024 &&
      Number(p.published) <= 65535,
  );
  requireValid(
    c.networks.backend.internal === true && c.networks.data.internal === true,
  );
  for (const group of [c.networks, c.volumes]) {
    for (const [key, r] of Object.entries(group)) {
      requireValid(!r.external && r.name === c.name + "_" + key);
    }
  }
  checkDeployment(c);
}
function checkDeployment(c) {
  const { web, api, mail, db } = c.services;
  const check = (ok) => {
    if (!ok) throw new Error("demo settings");
  };
  const keys = (obj, names) =>
    Object.keys(obj).sort().join(" ") === names.split(" ").sort().join(" ");
  check(
    keys(c.networks, "edge backend data") &&
      keys(c.volumes, "avatars batchlog dbdata"),
  );
  for (const res of [...Object.values(c.networks), ...Object.values(c.volumes)])
    check(!res.driver && !res.driver_opts);
  check(
    !api.build &&
      !mail.build &&
      !db.build &&
      keys(web.build, "context dockerfile"),
  );
  check(
    web.build.dockerfile.replaceAll("\\", "/") === "deploy/demo/web.Dockerfile",
  );
  const projectDir = web.build.context.replaceAll("\\", "/").replace(/\/$/, "");
  check(
    projectDir && web.pull_policy === "never" && api.pull_policy === "never",
  );
  const origin = web.environment.DEMO_ORIGIN;
  const port = web.ports[0].published;
  check(
    String(Number(port)) === String(port) && Number.isInteger(Number(port)),
  );
  const https =
    /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  check(
    origin === "http://127.0.0.1:" + port ||
      (typeof origin === "string" &&
        origin.length <= 261 &&
        https.test(origin)),
  );
  check(
    api.environment.APP_URL === origin &&
      ["^DEMO_ORIGIN$", "^DEMO_ORIGIN$$"].includes(
        web.environment.NGINX_ENVSUBST_FILTER,
      ),
  );
  check(keys(web.environment, "DEMO_ORIGIN NGINX_ENVSUBST_FILTER"));
  check(
    keys(
      api.environment,
      "APP_URL DB_HOST DB_NAME DB_USER DB_PASSWORD SMTP_HOST SMTP_PORT SMTP_FROM",
    ),
  );
  check(
    keys(
      db.environment,
      "MYSQL_DATABASE MYSQL_USER MYSQL_PASSWORD MYSQL_ROOT_PASSWORD",
    ),
  );
  check(keys(mail.environment, "MP_MAX_MESSAGES MP_QUIET"));
  const a = api.environment,
    d = db.environment;
  check(
    a.DB_NAME === "winter_demo" &&
      d.MYSQL_DATABASE === a.DB_NAME &&
      a.DB_HOST === "db" &&
      a.DB_USER === "winter" &&
      d.MYSQL_USER === a.DB_USER,
  );
  check(
    a.SMTP_HOST === "mail" &&
      a.SMTP_PORT === "1025" &&
      a.SMTP_FROM === "shop@example.test",
  );
  check(
    a.DB_PASSWORD === d.MYSQL_PASSWORD &&
      d.MYSQL_PASSWORD !== d.MYSQL_ROOT_PASSWORD,
  );
  for (const password of [d.MYSQL_PASSWORD, d.MYSQL_ROOT_PASSWORD])
    check(typeof password === "string" && /^[a-f0-9]{48,128}$/.test(password));
  check(web.image === "winter54-web:t5.4" && api.image === "winter54-api:t5.4");
  check(
    /^mysql:8\.4@sha256:[a-f0-9]{64}$/.test(db.image) &&
      /^axllent\/mailpit:v1\.35\.1@sha256:[a-f0-9]{64}$/.test(mail.image),
  );
  for (const [service, cpu, mem] of [
    [web, 0.25, 96],
    [api, 0.5, 352],
    [db, 0.5, 736],
    [mail, 0.15, 96],
  ]) {
    check(
      Number(service.cpus) === cpu &&
        Number(service.mem_limit) === mem * 1024 ** 2,
    );
    check(service.security_opt?.join() === "no-new-privileges:true");
    check(
      !service.cap_add &&
        !service.devices &&
        !service.entrypoint &&
        !service.env_file &&
        !service.extra_hosts &&
        !service.secrets &&
        !service.configs,
    );
  }
  check(web.cap_drop?.join() === "ALL" && !web.volumes && !mail.volumes);
  check(
    db.command?.join(" ") ===
      "--default-time-zone=+07:00 --max-connections=32 --innodb-buffer-pool-size=128M" &&
      !web.command &&
      !mail.command &&
      api.command.includes("php_admin_value session.name WINTER54DEMO") &&
      api.command.includes("php_admin_value session.cookie_path /api/") &&
      api.command.includes("MaxRequestWorkers 3"),
  );
  const volume = (s, name, path) =>
    s.volumes.some(
      (v) => v.type === "volume" && v.source === name && v.target === path,
    );
  check(
    api.volumes.length === 2 &&
      volume(api, "avatars", "/var/www/html/web/avatar") &&
      volume(api, "batchlog", "/var/www/html/batch/log"),
  );
  const sql = [
    "01-schema.sql",
    "02-seed.sql",
    "03-orders.sql",
    "04-history.sql",
    "05-variants.sql",
    "06-variant-demo.sql",
  ];
  check(
    db.volumes.length === sql.length + 1 &&
      volume(db, "dbdata", "/var/lib/mysql"),
  );
  for (const file of sql)
    check(
      db.volumes.some(
        (v) =>
          v.type === "bind" &&
          v.read_only === true &&
          v.bind?.create_host_path === false &&
          v.source.replaceAll("\\", "/") === projectDir + "/database/" + file &&
          v.target === "/docker-entrypoint-initdb.d/" + file,
      ),
    );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    verifyDemo(JSON.parse(readFileSync(0, "utf8").replace(/^\uFEFF/, "")));
    console.log("PASS demo Compose");
  } catch {
    console.error(
      "FAIL demo Compose. Check scope, port, origin, credentials, networks, limits and mounts.",
    );
    process.exitCode = 1;
  }
}
