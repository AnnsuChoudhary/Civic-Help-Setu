import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import RtiFeePaymentWorkspace from './RtiFeePaymentWorkspace';
const renderPage=()=>render(<MemoryRouter><RtiFeePaymentWorkspace/></MemoryRouter>);
describe('Right to Information Fee Payment and Receipt Troubleshooter',()=>{
 it('renders verification guidance and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'RTI Fee Payment and Receipt Troubleshooter'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive document detail',()=>{renderPage();const input=screen.getByLabelText('Public authority');fireEvent.change(input,{target:{value:'Example document'}});expect(input.value).toBe('Example document');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});