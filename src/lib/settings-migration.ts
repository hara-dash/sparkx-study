export function migrateSettings(storage: Storage) {
  if (storage.getItem("studychamp-settings-migrated") === "1") return;
  for (const key of Object.keys(storage)) {
    if (!key.startsWith("sprout-")) continue;
    const next = key.replace(/^sprout-/, "studychamp-");
    const value = storage.getItem(key);
    if (value !== null && storage.getItem(next) === null) storage.setItem(next, value);
  }
  storage.setItem("studychamp-settings-migrated", "1");
}