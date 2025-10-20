import { render, screen, fireEvent } from '@testing-library/react';
import LoginForm from '../../components/LoginForm';

describe('LoginForm', () => {
	test('valid input', () => {
		render(<LoginForm />);
		fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'validUser' } });
		fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'validPassword' } });
		fireEvent.click(screen.getByRole('button', { name: /submit/i }));
		expect(screen.getByText(/login successful/i)).toBeInTheDocument();
	});

	test('invalid username', () => {
		render(<LoginForm />);
		fireEvent.change(screen.getByLabelText(/username/i), { target: { value: '' } });
		fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'validPassword' } });
		fireEvent.click(screen.getByRole('button', { name: /submit/i }));
		expect(screen.getByText(/username is required/i)).toBeInTheDocument();
	});

	test('invalid password', () => {
		render(<LoginForm />);
		fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'validUser' } });
		fireEvent.change(screen.getByLabelText(/password/i), { target: { value: '' } });
		fireEvent.click(screen.getByRole('button', { name: /submit/i }));
		expect(screen.getByText(/password is required/i)).toBeInTheDocument();
	});

	test('invalid credentials', () => {
		render(<LoginForm />);
		fireEvent.change(screen.getByLabelText(/username/i), { target: { value: 'invalidUser' } });
		fireEvent.change(screen.getByLabelText(/password/i), { target: { value: 'invalidPassword' } });
		fireEvent.click(screen.getByRole('button', { name: /submit/i }));
		expect(screen.getByText(/login failed/i)).toBeInTheDocument();
	});
});