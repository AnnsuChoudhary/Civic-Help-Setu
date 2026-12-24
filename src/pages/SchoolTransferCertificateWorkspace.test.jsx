import React from 'react';
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import SchoolTransferCertificateWorkspace from './SchoolTransferCertificateWorkspace';
const renderPage=()=>render(<MemoryRouter><SchoolTransferCertificateWorkspace/></MemoryRouter>);
describe('Public School Transfer Certificate Delay Resolution Guide',()=>{
 it('renders the guide and privacy reminder',()=>{renderPage();expect(screen.getByRole('heading',{name:'Public School Transfer Certificate Delay Resolution Guide'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts school management details',()=>{renderPage();const input=screen.getByLabelText('School management type');fireEvent.change(input,{target:{value:'Government'}});expect(input.value).toBe('Government');});
 it('updates checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});