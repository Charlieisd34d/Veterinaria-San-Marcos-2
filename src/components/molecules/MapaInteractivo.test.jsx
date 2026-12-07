import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MapaInteractivo from './MapaInteractivo';

const propsMapa = {
  titulo: 'Cómo llegar',
  subtitulo: 'Encuéntranos en Rancagua.',
  nombre: 'Veterinaria San Marcos',
  descripcion: 'Clínica veterinaria',
  direccion: 'Av. Cachapoal 548, Rancagua',
  ciudad: 'Rancagua',
  region: "Región del Libertador General Bernardo O'Higgins",
  textoIndicaciones: 'Ver indicaciones',
  urlIndicaciones: 'https://maps.example/indicaciones',
  textoAlternativo: 'Mapa aproximado de la veterinaria',
  urlMapa: 'https://maps.example/sector',
  textoAclaracion: 'La ubicación se muestra de forma aproximada.',
};

describe('MapaInteractivo', () => {
  it('renderiza los datos del mapa y las indicaciones recibidos por props', () => {
    render(<MapaInteractivo {...propsMapa} />);

    const mapa = screen.getByTitle('Mapa aproximado de la veterinaria');
    const indicaciones = screen.getByRole('link', { name: 'Ver indicaciones' });

    expect(mapa).toHaveAttribute('src', 'https://maps.example/sector');
    expect(indicaciones).toHaveAttribute('href', 'https://maps.example/indicaciones');
    expect(screen.getByText('Cómo llegar')).toBeInTheDocument();
    expect(screen.getByText('Veterinaria San Marcos')).toBeInTheDocument();
    expect(screen.getByText('Clínica veterinaria')).toBeInTheDocument();
    expect(screen.getByText('Av. Cachapoal 548, Rancagua')).toBeInTheDocument();
    expect(screen.getByText('Región del Libertador General Bernardo O\'Higgins')).toBeInTheDocument();
    expect(screen.getByText('La ubicación se muestra de forma aproximada.')).toBeInTheDocument();
  });
});
