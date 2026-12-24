import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BirthRecordParentDetailWorkspace from './BirthRecordParentDetailWorkspace';
const renderPage=()=>render(<MemoryRouter><BirthRecordParentDetailWorkspace/></MemoryRouter>);
describe('Municipal Birth Certificate Parent Detail Correction Guide',()=>{
 it('renders guidance and privacy notice',()=>{renderPage();expect(screen.getByRole('heading',{name:'Municipal Birth Certificate Parent Detail Correction Guide'})).toBeTruthy();expect(screen.getByText(/Do not enter Aadhaar numbers/i)).toBeTruthy();});
 it('accepts a non-sensitive correction category',()=>{renderPage();const input=screen.getByLabelText('Correction type');fireEvent.change(input,{target:{value:'Parent name spelling correction'}});expect(input.value).toBe('Parent name spelling correction');});
 it('tracks checklist progress',()=>{renderPage();const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);expect(screen.getByRole('progressbar',{name:'Checklist completion'}).getAttribute('aria-valuenow')).toBe('13');});
});