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
