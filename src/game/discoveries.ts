import organs from "../organs.json";

const discoveryPrefix = "organ-guesser:discovered:v1:";

export function discoverOrgan(index: number) {
  try {
    localStorage.setItem(discoveryPrefix + organs[index].name, "1");
  } catch {
    // The game remains playable if browser storage is unavailable.
  }
}

export function readDiscoveries() {
  const discovered = new Set<number>();
  try {
    organs.forEach(({ name }, index) => {
      if (localStorage.getItem(discoveryPrefix + name) === "1") {
        discovered.add(index);
      }
    });
  } catch {
    // Show the saved discoveries already read.
  }
  return discovered;
}
