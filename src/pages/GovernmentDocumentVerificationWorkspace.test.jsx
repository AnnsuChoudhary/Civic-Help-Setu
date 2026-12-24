import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import GovernmentDocumentVerificationWorkspace from './GovernmentDocumentVerificationWorkspace';
const renderPage=()=>render(<MemoryRouter><GovernmentDocumentVerificationWorkspace/></MemoryRouter>);
describe('Government Document Download and Digital Signature Verification Guide',()=>{
 it('renders verification guidance and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Government Document Download and Signature Verification Guide'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive document detail',()=>{renderPage();const input=screen.getByLabelText('Document type');fireEvent.change(input,{target:{value:'Example document'}});expect(input.value).toBe('Example document');});
 it('tracks checklist completion',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});