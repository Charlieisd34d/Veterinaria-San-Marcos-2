import { createElement } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MapaContacto from './MapaContacto';

vi.mock('leaflet', () => ({
  default: { icon: vi.fn((options) => options) },
}));

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children, center, zoom }) => createElement(
    'div',
    { 'data-testid': 'mapa', 'data-center': center.join(','), 'data-zoom': zoom },
    children,
  ),
  Marker: ({ children, position }) => createElement(
    'div',
    { 'data-testid': 'marcador', 'data-position': position.join(',') },
    children,
  ),
  Popup: ({ children }) => createElement('div', { 'data-testid': 'ventana-informativa' }, children),
  TileLayer: ({ attribution }) => createElement('div', { 'data-testid': 'atribucion', 'data-attribution': attribution }),
}));

const ubicacion = {
  direccion: 'Avenida Cachapoal 95, Rancagua, Chile',
  latitud: -34.175521,
  longitud: -70.7422797,
  zoom: 17,
};

describe('MapaContacto', () => {
  it('renderiza mapa, marcador, información, atribución y enlace de indicaciones', () => {
    render(<MapaContacto ubicacion={ubicacion} />);

    expect(screen.getByTestId('mapa')).toHaveAttribute('data-center', '-34.175521,-70.7422797');
    expect(screen.getByTestId('mapa')).toHaveAttribute('data-zoom', '17');
    expect(screen.getByTestId('marcador')).toHaveAttribute('data-position', '-34.175521,-70.7422797');
    expect(screen.getByTestId('ventana-informativa')).toHaveTextContent('Referencia académica');
    expect(screen.getByTestId('atribucion')).toHaveAttribute('data-attribution', expect.stringContaining('OpenStreetMap'));
    expect(screen.getByText('Ubicación de referencia académica.')).toBeInTheDocument();

    const enlace = screen.getByRole('link', { name: /cómo llegar/i });
    expect(enlace).toHaveAttribute('target', '_blank');
    expect(enlace).toHaveAttribute('href', expect.stringContaining(encodeURIComponent(ubicacion.direccion)));
  });

  it('conserva el enlace alternativo cuando las coordenadas no están disponibles', () => {
    render(<MapaContacto ubicacion={{ direccion: ubicacion.direccion }} />);

    expect(screen.getByRole('alert')).toHaveTextContent('mapa no está disponible');
    expect(screen.getByRole('link', { name: /cómo llegar/i })).toBeInTheDocument();
  });
});
