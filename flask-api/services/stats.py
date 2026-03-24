def calculate_win_rate(games_played, games_won):
    """Calculate win rate as a percentage."""
    if games_played == 0:
        return 0.0
    return round((games_won / games_played) * 100, 2)

def get_player_rank(win_rate):
    """Get player rank based on win rate."""
    if win_rate >= 70:
        return 'Bingo Master'
    elif win_rate >= 50:
        return 'Expert Player'
    elif win_rate >= 30:
        return 'Intermediate'
    elif win_rate >= 10:
        return 'Beginner'
    else:
        return 'Newcomer'

def analyze_card_coverage(card, marked_numbers):
    """
    Analyze how much of the card is covered.
    Returns coverage percentage and lines near completion.
    """
    marked_set = set(marked_numbers)
    marked_set.add(0)  # FREE space

    total = len(card)
    marked_count = sum(1 for n in card if n in marked_set)
    coverage = round((marked_count / total) * 100, 2)

    grid = [card[i*5:(i+1)*5] for i in range(5)]

    lines_near_completion = []

    # Check rows
    for i, row in enumerate(grid):
        marked_in_line = sum(1 for n in row if n in marked_set)
        if marked_in_line >= 4:
            lines_near_completion.append({'type': 'row', 'index': i, 'marked': marked_in_line})

    # Check columns
    for col in range(5):
        marked_in_line = sum(1 for row in range(5) if grid[row][col] in marked_set)
        if marked_in_line >= 4:
            lines_near_completion.append({'type': 'col', 'index': col, 'marked': marked_in_line})

    return {
        'coverage': coverage,
        'marked_count': marked_count,
        'lines_near_completion': lines_near_completion
    }
