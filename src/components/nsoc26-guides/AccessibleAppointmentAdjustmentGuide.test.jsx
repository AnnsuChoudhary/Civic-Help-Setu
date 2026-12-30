// @vitest-environment jsdom
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import AccessibleAppointmentAdjustmentGuide from './AccessibleAppointmentAdjustmentGuide.jsx';
import guide from '../../data/nsoc26-guides/government-office-accessible-appointment-guide.js';
describe('AccessibleAppointmentAdjustmentGuide',()=>{
 it('renders the directory title and verification warning',()=>{render(<AccessibleAppointmentAdjustmentGuide guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Availability must be verified/)).toBeTruthy();});
 it('shows checklist and source guidance',()=>{render(<AccessibleAppointmentAdjustmentGuide guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Verification checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a draft listing and does not claim verification',()=>{render(<AccessibleAppointmentAdjustmentGuide guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Add service listing'}));fireEvent.change(screen.getByLabelText('Listing name'),{target:{value:'Sample public office'}});fireEvent.change(screen.getByLabelText('Service type'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('District / coverage area'),{target:{value:'Sample district'}});fireEvent.click(screen.getByRole('button',{name:'Save draft listing'}));expect(screen.getByText('Sample public office')).toBeTruthy();expect(screen.getByText(/Availability has not been verified/)).toBeTruthy();});

  it('searches appointment access scenarios and opens a selected pattern',()=>{
    render(<AccessibleAppointmentAdjustmentGuide guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Adjustment scenarios'}));
    expect(screen.getByText(/Showing 96 of 96 scenarios/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search access scenarios'),{target:{value:'step-free'}});
    expect(screen.getByText(/Showing 8 of 96 scenarios/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button',{name:/Step-free entrance/})[0]);
    expect(screen.getByText(/Questions to ask/)).toBeTruthy();
  });
  it('tracks appointment arrangement readiness',()=>{
    render(<AccessibleAppointmentAdjustmentGuide guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Adjustment scenarios'}));
    expect(screen.getByText(/Planning in progress/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Appointment date, location and department confirmed'));
    expect(screen.getByText(/Describe the functional access barrier/)).toBeTruthy();
  });
});
