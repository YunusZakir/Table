// Utilities for spreadsheet-like formulas and addressing

export function colIndexToName(index) {
  // Convert column index to name: 0 -> A, 25 -> Z, 26 -> AA
  let name = ''
  index = Number(index)
  
  do {
    const remainder = index % 26
    name = String.fromCharCode(65 + remainder) + name
    index = Math.floor(index / 26) - 1
  } while (index >= 0)
  
  return name
}

export function colNameToIndex(name) {
  // Convert column name to index: A -> 0, Z -> 25, AA -> 26
  let index = 0
  for (let i = 0; i < name.length; i++) {
    index = index * 26 + (name.charCodeAt(i) - 64)
  }
  return index - 1
}

export function addrFromRC(row, col) {
  // Convert row/column to address: (0, 0) -> A1
  return `${colIndexToName(col)}${row + 1}`
}

export function rcFromAddr(addr) {
  // Convert address to row/column: A1 -> { row: 0, col: 0 }
  const match = String(addr).toUpperCase().match(/^([A-Z]+)(\d+)$/)
  if (!match) return null
  
  const col = colNameToIndex(match[1])
  const row = parseInt(match[2], 10) - 1
  return { row, col }
}

// Tokenize formula like =A1+B2*3
function tokenize(formula) {
  const expression = formula.replace(/^=/, '').trim()
  const tokens = []
  let i = 0
  
  while (i < expression.length) {
    const char = expression[i]
    
    // Skip whitespace
    if (char === ' ') {
      i++
      continue
    }
    
    // Handle operators and parentheses
    if ('+-*/()'.includes(char)) {
      tokens.push({ type: 'op', value: char })
      i++
      continue
    }
    
    // Handle numbers
    if (/[0-9.]/.test(char)) {
      let j = i + 1
      while (j < expression.length && /[0-9.]/.test(expression[j])) {
        j++
      }
      tokens.push({ type: 'num', value: expression.slice(i, j) })
      i = j
      continue
    }
    
    // Handle cell references (A1, B2, etc.)
    if (/[A-Za-z]/.test(char)) {
      let j = i + 1
      while (j < expression.length && /[A-Za-z]/.test(expression[j])) {
        j++
      }
      let k = j
      while (k < expression.length && /[0-9]/.test(expression[k])) {
        k++
      }
      const cell = expression.slice(i, k)
      tokens.push({ type: 'cell', value: cell.toUpperCase() })
      i = k
      continue
    }
    
    throw new Error('Invalid character in formula')
  }
  
  return tokens
}

// Convert infix notation to Reverse Polish Notation using Shunting-yard algorithm
function toRPN(tokens) {
  const output = []
  const operators = []
  const precedence = { '+': 1, '-': 1, '*': 2, '/': 2 }
  
  tokens.forEach(token => {
    if (token.type === 'num' || token.type === 'cell') {
      output.push(token)
    } else if (token.type === 'op' && '+-*/'.includes(token.value)) {
      while (operators.length) {
        const top = operators[operators.length - 1]
        if (top.type === 'op' && '+-*/'.includes(top.value) && 
            precedence[top.value] >= precedence[token.value]) {
          output.push(operators.pop())
        } else {
          break
        }
      }
      operators.push(token)
    } else if (token.type === 'op' && token.value === '(') {
      operators.push(token)
    } else if (token.type === 'op' && token.value === ')') {
      while (operators.length && operators[operators.length - 1].value !== '(') {
        output.push(operators.pop())
      }
      if (!operators.length) {
        throw new Error('Mismatched parentheses')
      }
      operators.pop() // Remove the '('
    }
  })
  
  while (operators.length) {
    const token = operators.pop()
    if (token.value === '(' || token.value === ')') {
      throw new Error('Mismatched parentheses')
    }
    output.push(token)
  }
  
  return output
}

export function evaluateFormula(formula, getCellNumeric, visiting = new Set()) {
  const tokens = tokenize(formula)
  const rpn = toRPN(tokens)
  const stack = []
  
  for (const token of rpn) {
    if (token.type === 'num') {
      stack.push(parseFloat(token.value))
    } else if (token.type === 'cell') {
      const value = getCellNumeric(token.value, visiting)
      stack.push(Number.isFinite(value) ? value : 0)
    } else if (token.type === 'op') {
      const b = stack.pop()
      const a = stack.pop()
      
      if (a === undefined || b === undefined) {
        throw new Error('Invalid expression')
      }
      
      switch (token.value) {
        case '+':
          stack.push(a + b)
          break
        case '-':
          stack.push(a - b)
          break
        case '*':
          stack.push(a * b)
          break
        case '/':
          stack.push(b === 0 ? NaN : a / b)
          break
        default:
          throw new Error(`Unknown operator: ${token.value}`)
      }
    }
  }
  
  if (stack.length !== 1) {
    throw new Error('Invalid expression')
  }
  
  return stack[0]
}

export function recomputeAll(cells) {
  const cache = new Map()
  const errors = new Set()

  function getCellNumeric(addr, visiting = new Set()) {
    const address = addr.toUpperCase()
    
    // Return cached value if available
    if (cache.has(address)) {
      return cache.get(address)
    }
    
    const cell = cells[address]
    if (!cell || !cell.input || String(cell.input).trim() === '') {
      cache.set(address, 0)
      return 0
    }
    
    const input = String(cell.input)
    
    if (input.startsWith('=')) {
      // Handle formula
      if (visiting.has(address)) {
        // Circular reference detected
        errors.add(address)
        cache.set(address, NaN)
        return NaN
      }
      
      const nextVisiting = new Set([...visiting, address])
      try {
        const result = evaluateFormula(input, getCellNumeric, nextVisiting)
        cache.set(address, result)
        return result
      } catch (error) {
        errors.add(address)
        cache.set(address, NaN)
        return NaN
      }
    } else {
      // Handle plain value
      const number = parseFloat(input)
      if (!isNaN(number) && /^-?\d*(?:\.\d+)?$/.test(input.trim())) {
        cache.set(address, number)
        return number
      }
      cache.set(address, 0)
      return 0
    }
  }

  // Compute all cell values
  const values = {}
  for (const address of Object.keys(cells)) {
    const input = String(cells[address]?.input || '')
    if (input.startsWith('=')) {
      const result = getCellNumeric(address)
      values[address] = Number.isFinite(result) ? result : '#ERR'
    } else {
      values[address] = input
    }
  }
  
  return { values, errors: Array.from(errors) }
}
