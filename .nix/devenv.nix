{ pkgs, lib, config, inputs, ... }:

let
  port = "8080";
  hosts = {
    index = "salad.localhost";
    todo = "todo.salad.localhost";
    paper = "paper.salad.localhost";
    stocks = "stocks.salad.localhost";
    finance = "finance.salad.localhost";
  };
  origin = host: "http://${host}:${port}";
in
{
  # https://devenv.sh/basics/
  env.DATABASE_URL = "postgresql://salad@127.0.0.1:5432/salad";
  env.BETTER_AUTH_URL = "http://auth.salad.localhost:3001";
  env.AUTH_RPID = hosts.index;
  env.TRUSTED_ORIGINS = lib.concatMapStringsSep "," origin (lib.attrValues hosts);
  env.PLAID_URL = "https://production.plaid.com";

  # https://devenv.sh/packages/
  packages = [ pkgs.git pkgs.skopeo ];

  # https://devenv.sh/languages/
  languages = {
    javascript = {
      enable = true;
      package = pkgs.nodejs_latest;
      pnpm = {
        enable = true;
        install.enable = false;
        package = pkgs.pnpm;
      };
    };
    typescript.enable = true;
    go.enable = true;
  };

  # https://devenv.sh/processes/
  env.DEVENV_PROXY_LISTEN = "127.0.0.1:${port}";
  process.proxy.enable = true;
  processes = lib.mapAttrs (name: hostname: {
    exec = "pnpm -F @salad/${name} dev --port ${toString config.processes.${name}.ports.http.value} --strictPort";
    env.ORIGIN = origin hostname;
    env.DATABASE_URL = "postgresql://${name}@127.0.0.1:5432/salad";
    ports.http.allocate = 5173;
    proxy.hostname = hostname;
  }) hosts // {
    auth.exec = "pnpm -F @salad/api-auth dev";
  };

  # https://devenv.sh/services/
  services.postgres = {
    enable = true;
    package = pkgs.postgresql_18;
    listen_addresses = "127.0.0.1";
    port = 5432;
    initialDatabases = [ { name = "salad"; } ];
  };

  # https://devenv.sh/scripts/
  scripts.sync-live = {
    description = "replace the data on live with local's";
    exec = ''
      set -euo pipefail
      cd "$DEVENV_ROOT/.."
      ask() { psql "${config.env.DATABASE_URL}" -Atc "$1"; }
      owner="select user_id from account where provider_id = 'github'"
      me=$(ask "$owner")
      tables=$(ask "select string_agg(schemaname || '.' || tablename, ', ') from pg_tables where schemaname in ('core', 'finance')")
      data=$(pg_dump "${config.env.DATABASE_URL}" --data-only -t "core.*" -t "finance.*")
      key=$(ssh-keygen -lf ~/.ssh/id_ed25519.pub | cut -d" " -f2)
      trap 'railway ssh keys remove "$key"' EXIT
      railway ssh keys add --key "$key" --name sync-live
      railway ssh --service postgres -i ~/.ssh/id_ed25519 -- "sed s/$me/\$(psql -U postgres -Atc \"$owner\" railway)/ | psql -U postgres -qo /dev/null -v ON_ERROR_STOP=1 railway" <<SQL
      begin;
      truncate $tables;
      $data
      commit;
      SQL
      printf %s "$SEAL_KEY" | railway variable set SEAL_KEY --stdin --service finance
      echo "live now matches local"
    '';
  };

  # https://devenv.sh/basics/
  enterShell = ''
    echo " ▸ devenv online"
    echo "   node $(node --version)  ·  pnpm $(pnpm --version)"
  '';

  # https://devenv.sh/tasks/
  # tasks = {
  #   "myproj:setup".exec = "mytool build";
  #   "devenv:enterShell".after = [ "myproj:setup" ];
  # };

  # https://devenv.sh/tests/
  enterTest = ''
    git --version | grep --color=auto "${pkgs.git.version}"
  '';

  # https://devenv.sh/git-hooks/
  # git-hooks.hooks.shellcheck.enable = true;

  # See full reference at https://devenv.sh/reference/options/
}
