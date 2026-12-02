import { execute, initialState } from './linuxEngine.mjs';

const outputHas = text => (_state, result) => !result.error && result.output.includes(text);
const content = (path, text) => state => state.fs[path]?.text === text;
const home = '/home/student';

// Independent experiments inspired by the student workbook, without calendar prerequisites.
export const lessons = [
  {
    id: 'navigation', title: 'Find your way', icon: '>_', subtitle: 'Paths & directories',
    concept: 'The terminal is a way to give the operating system instructions. Every command runs from a current directory. Absolute paths start at /; relative paths start where you are. ~ means your home directory.',
    setup: [],
    steps: [
      { task: 'Find your current directory', command: 'pwd', why: 'pwd means print working directory. It tells you where relative paths will start.', expect: '/home/student appears. Nothing in the filesystem changes.', check: outputHas(home) },
      { task: 'Make a workspace', command: 'mkdir -p ~/practice', why: 'mkdir creates a directory. -p creates missing parents and allows a directory that already exists. Many successful Linux commands print nothing.', expect: 'A practice directory appears in the live filesystem.', check: state => state.fs[home+'/practice']?.type === 'dir' },
      { task: 'Move into the workspace', command: 'cd ~/practice', why: 'cd changes your shell’s current directory. It moves your location, not your files.', expect: 'The prompt and current directory change to /home/student/practice.', check: state => state.cwd === home+'/practice' },
      { task: 'Return to the parent directory', command: 'cd ..', why: '.. refers to the parent directory. From /home/student/practice, one level up is /home/student.', expect: 'You are back in your home directory. The practice folder still exists.', check: state => state.cwd === home && !!state.fs[home+'/practice'] }
    ]
  },
  {
    id: 'files', title: 'Make something', icon: '~/ ', subtitle: 'Files & redirection',
    concept: 'Files hold data. Commands can print data to the terminal or redirect it into a file. > replaces the file’s contents; >> adds to the end. Changing a filename does not change its contents.',
    setup: ['mkdir -p ~/practice', 'cd ~/practice'],
    steps: [
      { task: 'Write a message to a file', command: 'printf "Hello Linux\\n" > hello.txt', why: 'printf produces text. The shell sends that text into hello.txt using >. \\n adds a newline.', expect: 'hello.txt contains Hello Linux followed by a newline. The terminal stays quiet.', check: content(home+'/practice/hello.txt', 'Hello Linux\n') },
      { task: 'Read the message', command: 'cat hello.txt', why: 'cat sends file contents to the terminal. Reading a file does not modify it.', expect: 'Hello Linux appears in the terminal.', check: outputHas('Hello Linux') },
      { task: 'Add a second line', command: 'printf "I made this\\n" >> hello.txt', why: '>> appends. Using > here would replace the first line instead.', expect: 'The file keeps Hello Linux and gains a second line: I made this.', check: content(home+'/practice/hello.txt', 'Hello Linux\nI made this\n') },
      { task: 'Make a copy', command: 'cp hello.txt welcome.txt', why: 'cp reads a source file and creates a separate destination file. Both files should now contain the same text.', expect: 'hello.txt and welcome.txt both appear in the filesystem.', check: state => state.fs[home+'/practice/welcome.txt']?.text === 'Hello Linux\nI made this\n' && state.fs[home+'/practice/hello.txt']?.text === 'Hello Linux\nI made this\n' }
    ]
  },
  {
    id: 'logs', title: 'Investigate a log', icon: '|', subtitle: 'Search, pipes & evidence',
    concept: 'Small commands become powerful when combined. grep filters lines, a pipe | passes output to another command, and wc -l counts newline characters. The sample log is ready for you.',
    setup: ['mkdir -p ~/investigation', 'cd ~/investigation', 'printf "INFO started\\nERROR login\\nINFO ready\\nWARNING disk\\nERROR timeout\\n" > app.log'],
    steps: [
      { task: 'Inspect the sample log', command: 'cat -n app.log', why: '-n adds line numbers to the output. It does not put numbers into the file itself.', expect: 'Five numbered lines, with ERROR events on lines 2 and 5.', check: outputHas('ERROR timeout') },
      { task: 'Find the errors', command: 'grep -n ERROR app.log', why: 'grep selects lines containing ERROR. Matching is case-sensitive unless you use -i.', expect: 'Only the two ERROR lines appear, numbered 2 and 5.', check: (_state, r) => !r.error && r.output === '2:ERROR login\n5:ERROR timeout\n' },
      { task: 'Count errors with a pipeline', command: 'grep ERROR app.log | wc -l', why: '| connects the output of grep to the input of wc. No intermediate file is needed.', expect: '2 appears: there are two matching lines.', check: (_state, r) => !r.error && r.output.trim() === '2' },
      { task: 'Save your evidence', command: 'grep ERROR app.log > errors.txt', why: 'Redirection stores the filtered output. app.log remains unchanged.', expect: 'errors.txt contains just the login and timeout errors.', check: content(home+'/investigation/errors.txt', 'ERROR login\nERROR timeout\n') }
    ]
  },
  {
    id: 'permissions', title: 'Understand access', icon: 'rwx', subtitle: 'Owners & permissions',
    concept: 'Linux permissions are assigned to the owner, group and everyone else. Each digit combines read (4), write (2) and execute (1). A prepared report is owned by root and shared with labreader’s group.',
    setup: ['sudo adduser labreader', 'sudo groupadd tolab', 'sudo usermod -aG tolab labreader', 'sudo mkdir -p /tmp/team', 'printf "Team report\\n" | sudo tee /tmp/team/report.txt', 'sudo chown root:tolab /tmp/team/report.txt', 'sudo chmod 600 /tmp/team/report.txt', 'cd /tmp/team'],
    steps: [
      { task: 'Inspect ownership and permissions', command: 'ls -l /tmp/team/report.txt', why: '600 means the owner can read and write (6), but the group and everyone else have no access (0). The file is owned by root.', expect: '-rw------- and root tolab appear in the listing.', check: outputHas('-rw-------') },
      { task: 'Try reading as the other account', command: 'sudo -u labreader cat /tmp/team/report.txt', why: 'sudo -u runs the read as labreader. A permission failure is the expected result: membership alone does not grant access when the group digit is 0.', expect: 'Permission denied. This is a successful experiment, not a mistake.', check: (_state, r) => !!r.error && r.output.includes('Permission denied') },
      { task: 'Grant the group read access', command: 'sudo chmod 640 /tmp/team/report.txt', why: '640 keeps owner read/write (6), grants group read (4), and gives everyone else no access (0). sudo is needed because root owns the file.', expect: 'The live permissions change from 600 to 640.', check: state => state.fs['/tmp/team/report.txt']?.mode === 640 },
      { task: 'Prove the repair worked', command: 'sudo -u labreader cat /tmp/team/report.txt', why: 'Test with the same account that failed. Reading as root would not prove the group permission was repaired.', expect: 'Team report appears.', check: outputHas('Team report') }
    ]
  },
  {
    id: 'services', title: 'Fix a web server', icon: '◎', subtitle: 'Services & troubleshooting',
    concept: 'A service is a program managed in the background. A web request needs a running server listening on a port. This scenario starts with nginx installed but stopped: inspect, repair, then verify.',
    setup: ['sudo apt install nginx curl', 'sudo systemctl stop nginx'],
    steps: [
      { task: 'Reproduce the problem', command: 'curl -I http://127.0.0.1', why: 'curl makes a simulated HTTP request. -I asks for response headers. 127.0.0.1 is this machine itself.', expect: 'Failed to connect: nginx is stopped, so no web server is listening.', check: (_state, r) => !!r.error && r.output.includes('Failed to connect') },
      { task: 'Inspect the service', command: 'systemctl is-active nginx', why: 'systemctl queries the service manager. Check the cause before changing configuration.', expect: 'inactive appears.', check: (_state, r) => !r.error && r.output.trim() === 'inactive' },
      { task: 'Start nginx', command: 'sudo systemctl start nginx', why: 'Starting a system service needs administrative permission. Here sudo affects only the simulated machine.', expect: 'nginx becomes active in the live system panel.', check: state => state.services.nginx === 'active' },
      { task: 'Verify from the client’s perspective', command: 'curl -I http://127.0.0.1', why: 'An active service is useful only if it answers requests. Repeat the original failing check to prove recovery.', expect: 'HTTP/1.1 200 OK appears.', check: outputHas('200 OK') }
    ]
  },
  {
    id: 'processes', title: 'Control a process', icon: 'PID', subtitle: 'Jobs & process IDs',
    concept: 'A process is a running program with a process ID (PID). A background job lets you keep using the terminal. This model keeps jobs running until you stop them; it does not model elapsed sleep time.',
    setup: [],
    steps: [
      { task: 'Start a background job', command: 'sleep 300 &', why: '& starts the job in the background. The terminal prints its process ID.', expect: 'A sleep process appears in the live system panel.', check: state => Object.values(state.procs).includes('sleep') },
      { task: 'Remember its process ID', command: 'lab_pid=$!', why: '$! is the PID of the most recently started background job. Assign it to a variable so you do not have to guess a number.', expect: 'lab_pid stores the running job’s PID. Successful assignment prints nothing.', check: state => !!state.procs[state.vars.lab_pid] },
      { task: 'Inspect that process', command: 'ps -p "$lab_pid" -o pid,comm', why: 'ps lists processes. -p selects a PID; -o chooses the displayed columns. The shell expands the variable before running ps.', expect: 'The saved PID and sleep appear.', check: outputHas('sleep') },
      { task: 'Stop only that process', command: 'kill "$lab_pid"', why: 'kill sends a termination signal. Targeting the saved PID avoids stopping an unrelated process.', expect: 'The process disappears from the live system panel.', check: state => !!state.vars.lab_pid && !state.procs[state.vars.lab_pid] }
    ]
  }
];

export function prepareLesson(lesson) {
  let state = initialState();
  for (const command of lesson.setup) {
    const result = execute(state, command);
    if (result.error) throw new Error(`Unable to prepare ${lesson.id}: ${result.output}`);
    state = result.state;
  }
  return state;
}

export function explainResult(before, result, command) {
  if (result.error) {
    if (result.output.includes('Permission denied')) return 'Linux checked the account’s permissions and refused this operation. Inspect ownership with ls -l; compare the owner and group access. Some experiments deliberately expect this failure.';
    if (result.output.includes('No such file')) return 'The path could not be found. Use pwd to check your location and ls to inspect filenames. Linux filenames are case-sensitive.';
    if (result.output.includes('Failed to connect')) return 'The request reached the simulated machine, but nginx is not active. Check systemctl is-active nginx before retrying.';
    return 'The command did not complete. Read the terminal message, check the spelling and use the command reference for supported syntax.';
  }
  const after = result.state;
  const changes = [];
  if (before.cwd !== after.cwd) changes.push(`Current directory: ${before.cwd} → ${after.cwd}.`);
  for (const [path, node] of Object.entries(after.fs)) {
    const old = before.fs[path];
    if (!old) changes.push(`Created ${node.type === 'dir' ? 'directory' : 'file'} ${path}.`);
    else if (node.text !== old.text) changes.push(`Updated contents of ${path}.`);
    else if (node.mode !== old.mode || node.owner !== old.owner || node.group !== old.group) changes.push(`Access changed for ${path}: ${node.mode}, ${node.owner}:${node.group}.`);
  }
  for (const path of Object.keys(before.fs)) if (!after.fs[path]) changes.push(`Removed ${path}.`);
  for (const [service, status] of Object.entries(after.services)) if (before.services[service] !== status) changes.push(`${service} is now ${status}.`);
  for (const [pid, name] of Object.entries(after.procs)) if (!before.procs[pid]) changes.push(`Started ${name} with PID ${pid}.`);
  for (const pid of Object.keys(before.procs)) if (!after.procs[pid]) changes.push(`Stopped process ${pid}.`);
  for (const [name, value] of Object.entries(after.vars)) if (before.vars[name] !== value) changes.push(`Variable ${name} now holds ${value}.`);
  if (changes.length) return changes.slice(0, 5).join(' ');
  if (command.trim() === 'clear') return 'Cleared the terminal display. Your files and running services are unchanged.';
  return result.output ? 'This command displayed information without changing the files, location or running processes. Compare the output with the expected result.' : 'The command completed without terminal output. Linux commands often stay quiet on success; inspect the live system to see the result.';
}
