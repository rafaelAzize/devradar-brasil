import { fireEvent, render, screen } from '@testing-library/react';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { Input } from '../Field';

describe('UI', () => {
  it('Button desabilita durante carregamento', () => {
    render(<Button loading>Salvar</Button>);
    expect(screen.getByRole('button', { name: /salvar/i })).toBeDisabled();
  });

  it('Chip expõe estado pressionado', () => {
    const onClick = vi.fn();
    render(
      <Chip active onClick={onClick}>
        React
      </Chip>,
    );
    const chip = screen.getByRole('button', { name: /react/i });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chip);
    expect(onClick).toHaveBeenCalled();
  });

  it('Input associa rótulo e erro acessível', () => {
    render(<Input label="E-mail" error="E-mail inválido" />);
    const input = screen.getByLabelText('E-mail');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('E-mail inválido');
  });
});
