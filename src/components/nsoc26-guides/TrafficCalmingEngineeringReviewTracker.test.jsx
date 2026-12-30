// @vitest-environment jsdom
import {describe,expect,it} from 'vitest';
import {fireEvent,render,screen} from '@testing-library/react';
import TrafficCalmingEngineeringReviewTracker from './TrafficCalmingEngineeringReviewTracker.jsx';
import guide from '../../data/nsoc26-guides/public-road-traffic-calming-engineering-review.js';
describe('TrafficCalmingEngineeringReviewTracker',()=>{
 it('renders the reporting navigator and safety notice',()=>{render(<TrafficCalmingEngineeringReviewTracker guide={guide}/>);expect(screen.getByRole('heading',{name:guide.title})).toBeTruthy();expect(screen.getByText(/Confirm access and public right-of-way safely/)).toBeTruthy();});
 it('displays readiness tasks and jurisdiction guidance',()=>{render(<TrafficCalmingEngineeringReviewTracker guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Readiness checklist'}));expect(screen.getByText(guide.checklist[0].label)).toBeTruthy();fireEvent.click(screen.getByRole('button',{name:'Routing guidance'}));expect(screen.getByText(guide.steps[0].title)).toBeTruthy();});
 it('creates a local report draft',()=>{render(<TrafficCalmingEngineeringReviewTracker guide={guide}/>);fireEvent.click(screen.getByRole('button',{name:'Prepare a report'}));fireEvent.change(screen.getByLabelText('Report title'),{target:{value:'Public asset concern'}});fireEvent.change(screen.getByLabelText('Defect category'),{target:{value:guide.workspaceConfig.topics[0]}});fireEvent.change(screen.getByLabelText('Approximate public location'),{target:{value:'Near public crossing'}});fireEvent.click(screen.getByRole('button',{name:'Save local report'}));expect(screen.getByText('Public asset concern')).toBeTruthy();});

 it('searches the traffic calming scenario library and opens a detailed case',()=>{
  render(<TrafficCalmingEngineeringReviewTracker guide={guide}/>);
  fireEvent.click(screen.getByRole('button',{name:'Engineering scenarios'}));
  expect(screen.getByText(/Showing 96 of 96 scenarios/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Search scenarios'),{target:{value:'school approach'}});
  expect(screen.getByText(/Showing 12 of 96 scenarios/)).toBeTruthy();
  fireEvent.click(screen.getAllByRole('button',{name:/School approach road/})[0]);
  expect(screen.getByText(/Engineering review questions/)).toBeTruthy();
  expect(screen.getByText(/Safety limits/)).toBeTruthy();
 });
 it('tracks engineering review gaps and request preparation independently',()=>{
  render(<TrafficCalmingEngineeringReviewTracker guide={guide}/>);
  fireEvent.click(screen.getByRole('button',{name:'Engineering review'}));
  expect(screen.getByText(/Engineering review information incomplete/)).toBeTruthy();
  expect(screen.getByText(/Preparation in progress/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Observed concern'),{target:{value:'Speeding near a school crossing'}});
  expect(screen.getByText('Speeding concern near a public facility')).toBeTruthy();
  expect(screen.getByText(/Request for traffic-calming and road-safety engineering review/)).toBeTruthy();
 });
});
