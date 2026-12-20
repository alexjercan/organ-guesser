{
  description = "Organ Guesser.io";

  inputs = {
    nixpkgs.url = "github:nixos/nixpkgs/nixos-unstable";
    flake-parts.url = "github:hercules-ci/flake-parts";
  };

  outputs = inputs:
    inputs.flake-parts.lib.mkFlake { inherit inputs; } {
      systems = [ "x86_64-linux" "aarch64-linux" "x86_64-darwin" "aarch64-darwin" ];

      perSystem = { pkgs, ... }: {
        devShells.default = pkgs.mkShell {
          packages = [ pkgs.nodejs_24 ];
        };

        packages.default = pkgs.buildNpmPackage {
          pname = "organ-guesser";
          version = (builtins.fromJSON (builtins.readFile ./package.json)).version;
          src = pkgs.lib.cleanSourceWith {
            src = ./.;
            filter = path: type:
              pkgs.lib.cleanSourceFilter path type
              && !(builtins.elem (builtins.baseNameOf path) [ "node_modules" "dist" "result" ]);
          };
          nodejs = pkgs.nodejs_24;
          npmDepsHash = "sha256-Wu6IntoH9b3hLr3V0yBOCjtJMfXiKm945HZmnNUhD78=";

          installPhase = ''
            runHook preInstall
            mkdir -p "$out"
            cp -R dist/. "$out/"
            runHook postInstall
          '';
        };
      };
    };
}
