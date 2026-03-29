name: coding-runner
args:
  request:
    default: ""
  workspacePath:
    default: ""
steps:
  - id: task-create
    command: CODING_RUNNER_WORKSPACE_PATH="${workspacePath}" node --import tsx src/cli/cli.ts create "${request}"

  - id: task-id
    command: node -e 'const task = JSON.parse(process.argv[1]); console.log(task.id)' '$task-create.stdout'

  - id: first-pass
    command: node --import tsx src/cli/pipeline-cli.ts $task-id.stdout

  - id: task-show-after-first-pass
    command: node --import tsx src/cli/cli.ts show $task-id.stdout

  - id: second-pass
    command: node --import tsx src/cli/pipeline-cli.ts $task-id.stdout

  - id: task-show-final
    command: node --import tsx src/cli/cli.ts show $task-id.stdout

  - id: output
    command: echo "coding runner workflow completed"
