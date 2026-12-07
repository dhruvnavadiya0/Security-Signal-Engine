import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { TargetSelector, type SelectedTarget } from './scanner/TargetSelector';

describe('TargetSelector Component', () => {
  it('switches between project and website modes', () => {
    const onChange = vi.fn();
    const target: SelectedTarget = {
      mode: 'PROJECT',
      target: '',
      isReady: false,
      statusText: 'SELECT PROJECT',
    };

    render(
      <TargetSelector
        selectedTarget={target}
        onChangeTarget={onChange}
      />
    );

    expect(screen.getByText(/DROP PROJECT HERE/i)).toBeInTheDocument();

    const websiteBtn = screen.getByRole('button', { name: /\[ WEBSITE \]/i });
    fireEvent.click(websiteBtn);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'WEBSITE',
        isReady: true,
      })
    );
  });

  it('renders verified project target information', () => {
    const onChange = vi.fn();
    const target: SelectedTarget = {
      mode: 'PROJECT',
      target: 'C:\\Users\\test\\workspace',
      projectName: 'my-security-project',
      isReady: true,
      statusText: 'READY',
    };

    render(
      <TargetSelector
        selectedTarget={target}
        onChangeTarget={onChange}
      />
    );

    expect(screen.getByText('my-security-project')).toBeInTheDocument();
    expect(screen.getByText('C:\\Users\\test\\workspace')).toBeInTheDocument();
    expect(screen.getByText('READY')).toBeInTheDocument();
  });
});
