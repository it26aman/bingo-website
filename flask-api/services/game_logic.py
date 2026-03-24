import random

def generate_bingo_card():
    """
    Generate a standard 5x5 bingo card.
    B: 1-15, I: 16-30, N: 31-45, G: 46-60, O: 61-75
    Center (index 12) is FREE (0).
    Returns a flat list of 25 numbers.
    """
    ranges = [
        range(1, 16),   # B
        range(16, 31),  # I
        range(31, 46),  # N
        range(46, 61),  # G
        range(61, 76),  # O
    ]
    card = []
    for col_range in ranges:
        col = random.sample(list(col_range), 5)
        card.extend(col)
    # Rearrange from column-major to row-major
    grid = [[card[col * 5 + row] for col in range(5)] for row in range(5)]
    flat = [num for row in grid for num in row]
    # Set center to FREE
    flat[12] = 0
    return flat

def validate_bingo(card, marked_numbers):
    """
    Check if a bingo card has a winning pattern.
    card: list of 25 numbers (flat, row-major)
    marked_numbers: list of numbers that have been marked
    Returns True if bingo, False otherwise.
    """
    marked_set = set(marked_numbers)
    marked_set.add(0)  # FREE space is always marked

    grid = [card[i*5:(i+1)*5] for i in range(5)]

    # Check rows
    for row in grid:
        if all(n in marked_set for n in row):
            return True

    # Check columns
    for col in range(5):
        if all(grid[row][col] in marked_set for row in range(5)):
            return True

    # Check diagonals
    if all(grid[i][i] in marked_set for i in range(5)):
        return True
    if all(grid[i][4-i] in marked_set for i in range(5)):
        return True

    return False

def get_winning_pattern(card, marked_numbers):
    """
    Return which pattern won (row, col, or diagonal indices).
    """
    marked_set = set(marked_numbers)
    marked_set.add(0)
    grid = [card[i*5:(i+1)*5] for i in range(5)]

    for i, row in enumerate(grid):
        if all(n in marked_set for n in row):
            return {'type': 'row', 'index': i}

    for col in range(5):
        if all(grid[row][col] in marked_set for row in range(5)):
            return {'type': 'col', 'index': col}

    if all(grid[i][i] in marked_set for i in range(5)):
        return {'type': 'diagonal', 'index': 0}

    if all(grid[i][4-i] in marked_set for i in range(5)):
        return {'type': 'diagonal', 'index': 1}

    return None

def generate_number_sequence():
    """Generate a shuffled sequence of all 75 bingo numbers."""
    numbers = list(range(1, 76))
    random.shuffle(numbers)
    return numbers
