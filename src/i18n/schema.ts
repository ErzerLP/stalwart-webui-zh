// SPDX-License-Identifier: AGPL-3.0-only
import type { LayoutSubItem, Schema } from '../types/schema';

type Translate = (english: string, location: string) => string;

/** Apply translations only to the display slots defined by the community schema.
 * Never traverse JMAP payloads (defaults, action properties, static filters, etc.).
 * The release check uses this same visitor to report the exact field to review.
 */
export function localizeSchema(input: Schema, translate: Translate): Schema {
  const out = structuredClone(input);
  const text = (location: string, source: string) => (source ? translate(source, location) : source);

  for (const [id, obj] of Object.entries(out.objects)) {
    if (obj.type !== 'view') obj.description = text(`objects.${id}.description`, obj.description);
  }
  for (const [id, schema] of Object.entries(out.schemas)) {
    if (schema.type === 'multiple') {
      for (const variant of schema.variants) {
        variant.label = text(`schemas.${id}.variants.${variant.name}.label`, variant.label);
      }
    }
  }
  for (const [id, fields] of Object.entries(out.fields)) {
    for (const [name, prop] of Object.entries(fields.properties)) {
      prop.description = text(`fields.${id}.${name}.description`, prop.description);
    }
  }
  for (const [id, form] of Object.entries(out.forms)) {
    for (const key of ['title', 'subtitle'] as const) {
      if (form[key]) form[key] = text(`forms.${id}.${key}`, form[key]);
    }
    for (const [index, section] of form.sections.entries()) {
      if (section.title) section.title = text(`forms.${id}.sections[${index}].title`, section.title);
      for (const field of section.fields) {
        for (const key of ['label', 'keyLabel', 'valueLabel', 'placeholder'] as const) {
          if (field[key]) field[key] = text(`forms.${id}.${field.name}.${key}`, field[key]);
        }
      }
    }
  }
  for (const [id, list] of Object.entries(out.lists)) {
    for (const key of ['title', 'subtitle', 'singularName', 'pluralName'] as const) {
      if (list[key]) list[key] = text(`lists.${id}.${key}`, list[key]);
    }
    for (const col of list.columns) col.label = text(`lists.${id}.columns.${col.name}.label`, col.label);
    for (const filter of list.filters ?? [])
      filter.label = text(`lists.${id}.filters.${filter.field}.label`, filter.label);
    for (const key of ['itemActions', 'massActions'] as const) {
      for (const [n, action] of (list[key] ?? []).entries()) {
        if (action.type !== 'separator') action.label = text(`lists.${id}.${key}[${n}].label`, action.label);
      }
    }
  }
  for (const [id, variants] of Object.entries(out.enums)) {
    for (const variant of variants) {
      variant.label = text(`enums.${id}.${variant.name}.label`, variant.label);
      if (variant.explanation)
        variant.explanation = text(`enums.${id}.${variant.name}.explanation`, variant.explanation);
    }
  }
  function translateItems(items: LayoutSubItem[], path: string) {
    for (const item of items) {
      const location = `${path}.${item.type === 'link' ? item.viewName : item.name}`;
      item.name = text(`${location}.name`, item.name);
      if (item.type === 'container') translateItems(item.items, location);
    }
  }
  for (const layout of out.layouts) {
    const path = `layouts.${layout.name}`;
    // layout.name is a URL segment and a persistence key; only the caption changes.
    layout.displayName = text(`${path}.name`, layout.name);
    for (const item of layout.items) {
      if ('link' in item) item.link.name = text(`${path}.${item.link.viewName}.name`, item.link.name);
      else {
        const location = `${path}.${item.container.name}`;
        item.container.name = text(`${location}.name`, item.container.name);
        translateItems(item.container.items, location);
      }
    }
  }
  return out;
}
