type Row = Record<string, unknown>
function object(value: unknown): Row | undefined {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Row : undefined
}
// Presence of the frozen prescription is authoritative, including an empty item list.
// Never combine it with the process formula or replace it with current master data.
export function frozenPrescriptionItems(batch: Row | null | undefined): Row[] {
  const snapshot = object(object(batch?.processSnapshot)?.snapshot)
  const recipe = object(snapshot?.prescription) ?? object(object(snapshot?.process)?.formula)
  const materials = Array.isArray(snapshot?.materials) ? snapshot.materials as Row[] : []
  return (Array.isArray(recipe?.items) ? recipe.items as Row[] : []).map(item => ({
    ...item,
    materialName: item.materialName ?? materials.find(m => String(m.id ?? m.materialId) === String(item.materialId))?.materialName,
  }))
}
