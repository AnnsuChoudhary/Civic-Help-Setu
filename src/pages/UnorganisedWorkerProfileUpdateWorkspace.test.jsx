import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import UnorganisedWorkerProfileUpdateWorkspace from './UnorganisedWorkerProfileUpdateWorkspace';
const renderPage=()=>render(<MemoryRouter><UnorganisedWorkerProfileUpdateWorkspace/></MemoryRouter>);
describe('Unorganised Worker Registration Detail Update Guide',()=>{
 it('renders the workspace and privacy warning',()=>{renderPage();expect(screen.getByRole('heading',{name:'Unorganised Worker Registration Update Planner'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive detail',()=>{renderPage();const input=screen.getByLabelText('Registration portal');fireEvent.change(input,{target:{value:'Example'}});expect(input.value).toBe('Example');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});