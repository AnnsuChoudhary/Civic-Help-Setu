import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import GovernmentFormGlossaryWorkspace from './GovernmentFormGlossaryWorkspace';
const renderPage=()=>render(<MemoryRouter><GovernmentFormGlossaryWorkspace/></MemoryRouter>);
describe('Multilingual Government Form Glossary and Field Explanation Library',()=>{
 it('renders bilingual glossary and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Multilingual Government Form Glossary'})).toBeTruthy();expect(screen.getByText(/पावती/)).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('filters entries by search term',()=>{renderPage();const input=screen.getByPlaceholderText('Try acknowledgement or पावती');fireEvent.change(input,{target:{value:'jurisdiction'}});expect(screen.getByText(/The area or subject for which an office/i)).toBeTruthy();expect(screen.queryByText(/A receipt or reference confirming/i)).toBeNull();});
 it('updates checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});