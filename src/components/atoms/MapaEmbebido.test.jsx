import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MapaEmbebido from './MapaEmbebido';

describe('MapaEmbebido', () => {
  it('usa la URL y el texto alternativo recibidos por props', () => {
    render(
      <MapaEmbebido
        url="https://maps.example/sector"
        textoAlternativo="Mapa del sector"
      />,
    );

    expect(screen.getByTitle('Mapa del sector')).toHaveAttribute(
      'src',
      'https://maps.example/sector',
    );
  });
});
