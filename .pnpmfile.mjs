// The development toolchain uses Kit 3. Resolve the Kit 2 peers of these
// libraries privately, without changing the dependencies published to npm.
export const hooks = {
  readPackage(pkg) {
    if (["runed@0.35.1", "runed@0.37.1", "sveltekit-superforms@2.30.2"].includes(`${pkg.name}@${pkg.version}`)) {
      delete pkg.peerDependencies["@sveltejs/kit"];
      delete pkg.peerDependenciesMeta?.["@sveltejs/kit"];
      pkg.dependencies = { ...pkg.dependencies, "@sveltejs/kit": "2.70.2" };
    }
    return pkg;
  },
};
