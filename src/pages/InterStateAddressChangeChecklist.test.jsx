import {afterEach,beforeEach,describe,expect,it} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import Page from './InterStateAddressChangeChecklist';
beforeEach(()=>localStorage.clear());afterEach(cleanup);
describe('Inter-State Address Change and Public Service Update Checklist',()=>{
it('renders the guide and jurisdiction selector',()=>{render(<Page/>);expect(screen.getByRole('heading',{name:'Inter-State Address Change and Public Service Update Checklist'})).toBeTruthy();expect(screen.getByLabelText(/state \/ union territory/i)).toBeTruthy();});
it('allows a visitor to mark a step complete',()=>{render(<Page/>);const box=screen.getAllByRole('checkbox')[0];fireEvent.click(box);expect(box.checked).toBe(true);});
it('rejects non-HTTPS source links',()=>{render(<Page/>);fireEvent.change(screen.getByLabelText(/source \/ notice title/i),{target:{value:'Department notice'}});fireEvent.change(screen.getByLabelText(/official https url/i),{target:{value:'http://example.com'}});fireEvent.click(screen.getByRole('button',{name:/add source record/i}));expect(screen.getByRole('alert').textContent).toMatch(/valid HTTPS/i);});
it('warns against storing sensitive identifiers',()=>{render(<Page/>);expect(screen.getByText(/do not enter identity, bank, medical or case identifiers/i)).toBeTruthy();});
});