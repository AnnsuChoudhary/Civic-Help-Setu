export const pack = {
  version: 1,
  cases: [
    {
      id: 'lake',
      title: 'A day in Lake Ward',
      objective:
        'Find a bus, report a broken light and manage library alerts. Finish with only the access you still need.',
      levels: [
        {
          id: 'location',
          title: 'Location access',
          document: 'Loop Bus · Find a stop',
          evidence:
            'Your ticket says Lake Gate. The timetable offers a stop list or precise location access. Both show the same departures.',
          hint: 'What do you already know from the ticket?',
          reason:
            'The stop list already includes Lake Gate. Choosing it gives the same departures without sharing coordinates.',
          preferred: 'list',
          options: {
            always: [
              'Allow precise location all day',
              'Loop Bus can see location even after the trip.',
              'Background access',
            ],
            list: ['Pick Lake Gate from the list', 'The timetable opens without location access.'],
            once: [
              'Share location for this search',
              'The app sees one precise location. Access then expires.',
              'Unnecessary location',
            ],
          },
        },
        {
          id: 'report',
          title: 'Minimum data',
          document: 'Fix Lane · Streetlight report',
          evidence:
            'The repair desk needs only pole L4 and a fault category. A sample photo also shows a house number and a bystander. The photo and contact list are optional.',
          hint: 'Which fields help the repair team identify the fault?',
          reason:
            'The pole code locates the lamp. The category describes the problem. Neither a photo of a bystander nor a contact list helps this repair.',
          preferred: 'basic',
          options: {
            basic: ['Send L4 and “light out” only', 'The desk receives the two required fields.'],
            photo: [
              'Include the sample street photo',
              'The desk also sees a face and house number.',
              'Extra personal details',
            ],
            contacts: [
              'Attach the sample contact list',
              'Other people’s details go to the desk.',
              'Unrelated contacts',
            ],
          },
        },
        {
          id: 'alerts',
          title: 'Separate purposes',
          document: 'Page Park · Library reminders',
          evidence:
            'You want due-date reminders for one month. The library offers separate switches for reminders and partner promotions. Both start off. You can change them later.',
          hint: 'Which switch serves your goal?',
          reason:
            'Only reminders are needed. Partner messages have a separate purpose and can stay off.',
          preferred: 'due',
          options: {
            bundle: [
              'Enable reminders and partner promotions',
              'Both library reminders and partner messages are active.',
              'Extra sharing',
            ],
            due: [
              'Enable only due-date reminders',
              'Reminders are active. Partner sharing stays off.',
            ],
          },
        },
        {
          id: 'message',
          title: 'Unexpected message',
          document: 'Fix Lane · Message preview',
          evidence:
            '“Repair blocked! Confirm in five minutes using our link. Send your sign-in code.” Your receipt says status checks happen inside Fix Lane using the report number alone.',
          hint: 'Compare the request with the receipt. How could you check independently?',
          reason:
            'The message adds urgency and asks for a secret the receipt never requires. Open the known app independently and use its report screen.',
          preferred: 'app',
          options: {
            reply: [
              'Accept the simulated code request',
              'The fictional sender obtains a sign-in secret.',
              'Secret disclosed',
            ],
            link: [
              'Use the message link to check',
              'The destination has not been verified.',
              'Unknown destination',
            ],
            app: [
              'Ignore the link and open Fix Lane directly',
              'The report is still queued. No code was shared.',
            ],
          },
        },
        {
          id: 'withdraw',
          title: 'Withdraw consent',
          document: 'Page Park · One month later',
          evidence:
            'Your books are back. Reminders are on and promotions are off. The preferences screen says Save stops future messages. Muting only hides notifications.',
          hint: 'Where is the original choice stored?',
          reason:
            'Switch off reminders at the source and verify the saved setting. Muting does not change a subscription. Stopping future messages does not confirm deletion of past records.',
          preferred: 'off',
          options: {
            off: ['Turn off reminders, save and verify', 'Both library switches now show off.'],
            mute: [
              'Mute notifications on the device',
              'The library still sends reminders.',
              'Subscription active',
            ],
          },
          variants: [
            {
              when: { alerts: 'bundle' },
              evidence:
                'Your books are back. Reminders and partner promotions are both on. Each switch controls future messages separately. You want neither.',
              hint: 'Check both switches you enabled earlier.',
              reason:
                'Each purpose has its own control. Save both as off and check the confirmation. Earlier transfers are a separate question.',
              preferred: 'both',
              options: {
                single: [
                  'Stop reminders only',
                  'Partners can still send promotions.',
                  'Partner sharing active',
                ],
                both: ['Turn both off, save and verify', 'Both future message streams stop.'],
              },
            },
          ],
        },
        {
          id: 'cleanup',
          title: 'Permission check',
          document: 'Loop Bus · End of the trip',
          evidence:
            'The device panel shows location off. You have finished travelling. A pop-up offers to turn on precise tracking for quicker searches next time.',
          hint: 'Do you still need a location feature?',
          reason:
            'The device panel confirms there is no active grant. Leave it off. A future stop search can still use the list.',
          preferred: 'leave',
          options: {
            track: [
              'Enable tracking for future trips',
              'Precise location is now available in the background.',
              'New background access',
            ],
            leave: ['Leave location off', 'Loop Bus has no ongoing access.'],
          },
          variants: [
            {
              when: { location: 'always' },
              evidence:
                'The device panel still shows “Allow all the time”. Closing the timetable leaves this grant active. You have finished travelling.',
              hint: 'Which control changes the permission itself?',
              reason:
                'The device panel confirms the earlier grant is still active. Revoke location there and verify the new state. This stops future access without erasing earlier observations.',
              preferred: 'revoke',
              options: {
                revoke: [
                  'Revoke location in settings and verify',
                  'The device panel now shows location off.',
                ],
                close: [
                  'Close the timetable only',
                  'Loop Bus keeps background location access.',
                  'Location still active',
                ],
              },
            },
          ],
        },
      ],
    },
  ],
};
