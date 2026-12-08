import type { AddressInputProps, PostalAddressCandidate } from "@mutsuna/ui/address-input";

type PostalShard = {
  localities: [prefecture: string, city: string][];
  codes: Record<string, [localityIndex: number, town: string][]>;
};

const shardUrls = import.meta.glob<string>("./assets/japan-postal/*.json", {
  eager: true, query: "?url", import: "default",
});
const loaded = new Map<string, PostalShard>();
const cityOnly = /^(以下に掲載がない場合|.+の次に番地がくる場合|.+一円|一円)$/;

export const lookupJapanesePostalCode: NonNullable<AddressInputProps["lookupPostalCode"]> =
  async ({ country, postalCode, signal }): Promise<PostalAddressCandidate[]> => {
    if (country !== "JP" || !/^[0-9]{7}$/.test(postalCode)) return [];
    const prefix = postalCode[0];
    const asset = shardUrls["./assets/japan-postal/" + prefix + ".json"];
    if (!asset) return [];
    let shard = loaded.get(prefix);
    if (!shard) {
      const response = await fetch(asset, { signal });
      if (!response.ok) throw new Error("Could not load Japan Post data");
      shard = await response.json() as PostalShard;
      loaded.set(prefix, shard);
    }
    signal.throwIfAborted();
    return (shard.codes[postalCode.slice(1)] ?? []).map(([areaIndex, town], index) => {
      const [administrativeArea, locality] = shard.localities[areaIndex];
      const townName = cityOnly.test(town) ? "" : town;
      return {
        id: postalCode + "-" + index,
        label: administrativeArea + locality + townName,
        address: { administrativeArea, locality, addressLine1: townName || undefined },
      };
    });
  };
