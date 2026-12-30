// @vitest-environment jsdom
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import BridgeInspectionDisclosureNavigator from './BridgeInspectionDisclosureNavigator.jsx';
import guide from '../../data/nsoc26-guides/public-bridge-inspection-defect-reporting.js';
describe('BridgeInspectionDisclosureNavigator',()=>{
 it('renders the reporting navigator and safety notice',()=>{render(<BridgeInspectionDisclosureNavigator guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Do not enter traffic lanes/)).toBeTruthy();});
 it('displays readiness tasks and jurisdiction guidance',()=>{render(<BridgeInspectionDisclosureNavigator guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Readiness checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Routing guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a local report draft',()=>{render(<BridgeInspectionDisclosureNavigator guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Prepare a report'}));fireEvent.change(screen.getByLabelText('Report title'),{target:{value:'Public asset concern'}});fireEvent.change(screen.getByLabelText('Defect category'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('Approximate public location'),{target:{value:'Near public crossing'}});fireEvent.click(screen.getByRole('button',{name:'Save local report'}));expect(screen.getByText('Public asset concern')).toBeTruthy();});

  it('searches bridge inspection scenarios and displays safety guidance',()=>{
    render(<BridgeInspectionDisclosureNavigator guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Inspection scenarios'}));
    expect(screen.getByText(/Showing 96 of 96 scenarios/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Search bridge concerns'),{target:{value:'corrosion'}});
    expect(screen.getByText(/Showing 8 of 96 scenarios/)).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button',{name:/Corrosion or exposed reinforcement/})[0]);
    expect(screen.getByText(/Safe observations/)).toBeTruthy();
  });
  it('classifies bridge concerns without presenting a structural verdict',()=>{
    render(<BridgeInspectionDisclosureNavigator guide={guide}/>);
    fireEvent.click(screen.getByRole('button',{name:'Inspection scenarios'}));
    fireEvent.change(screen.getByLabelText('Observed concern'),{target:{value:'Visible crack in bridge deck'}});
    expect(screen.getByText(/Visible crack or fracture/)).toBeTruthy();
    expect(screen.getByText(/not engineering assessments/i)).toBeTruthy();
  });
});
