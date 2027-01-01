// Real screenshots of the app (fictitious data) and their Spanish alt text.
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/product/*.png', { eager: true });

const sectors = {
  peluquerias: 'una peluquería',
  estetica: 'un centro de estética',
  fisioterapia: 'un centro de fisioterapia',
  clinicas: 'una consulta de psicología',
  dentistas: 'una clínica dental',
  veterinarias: 'una clínica veterinaria',
  tatuajes: 'un estudio de tatuajes',
  spas: 'un spa',
  restaurantes: 'un restaurante',
  turismo: 'una empresa de turismo activo',
} as const;

export type Sector = keyof typeof sectors;

export type ShotName =
  | `${Sector}-panel`
  | `${Sector}-reserva`
  | 'home-estadisticas'
  | 'home-clientes'
  | 'home-recordatorios';

const homeAlts = {
  'home-estadisticas': 'Pantalla de estadísticas de Agenda de Reservas con el resumen de actividad del negocio',
  'home-clientes': 'Listado de clientes en el panel de Agenda de Reservas',
  'home-recordatorios': 'Pantalla de recordatorios automáticos en el panel de Agenda de Reservas',
};

const panelScreens: Partial<Record<Sector, string>> = {
  restaurantes: 'Plano de sala con mesas ocupadas en el panel de reservas de',
  turismo: 'Panel de gestión de reservas de',
};

export function shot(name: ShotName): { src: ImageMetadata; alt: string } {
  const file = files[`../assets/product/${name}.png`];
  if (!file) throw new Error(`Missing product screenshot: src/assets/product/${name}.png`);

  if (name in homeAlts) return { src: file.default, alt: homeAlts[name as keyof typeof homeAlts] };

  const [sector, kind] = name.split('-') as [Sector, 'panel' | 'reserva'];
  const alt = kind === 'reserva'
    ? `Página de reservas online de ${sectors[sector]} vista en un móvil`
    : `${panelScreens[sector] ?? 'Vista de día del calendario de citas de'} ${sectors[sector]} en Agenda de Reservas`;
  return { src: file.default, alt };
}
