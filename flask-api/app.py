from flask import Flask, request, jsonify
from flask_cors import CORS
from services.game_logic import generate_bingo_card, validate_bingo, get_winning_pattern, generate_number_sequence
from services.stats import calculate_win_rate, get_player_rank, analyze_card_coverage
from config import Config

app = Flask(__name__)
CORS(app)

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok', 'service': 'bingo-flask-api'})

@app.route('/api/generate-card', methods=['POST'])
def generate_card():
    card = generate_bingo_card()
    return jsonify({'card': card})

@app.route('/api/validate-bingo', methods=['POST'])
def validate_bingo_route():
    data = request.get_json()
    if not data or 'card' not in data or 'marked_numbers' not in data:
        return jsonify({'error': 'Missing card or marked_numbers'}), 400
    card = data['card']
    marked_numbers = data['marked_numbers']
    is_bingo = validate_bingo(card, marked_numbers)
    pattern = get_winning_pattern(card, marked_numbers) if is_bingo else None
    return jsonify({'is_bingo': is_bingo, 'pattern': pattern})

@app.route('/api/generate-sequence', methods=['POST'])
def generate_sequence():
    sequence = generate_number_sequence()
    return jsonify({'sequence': sequence})

@app.route('/api/stats/win-rate', methods=['POST'])
def win_rate():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'Missing data'}), 400
    games_played = data.get('games_played', 0)
    games_won = data.get('games_won', 0)
    rate = calculate_win_rate(games_played, games_won)
    rank = get_player_rank(rate)
    return jsonify({'win_rate': rate, 'rank': rank})

@app.route('/api/stats/card-analysis', methods=['POST'])
def card_analysis():
    data = request.get_json()
    if not data or 'card' not in data or 'marked_numbers' not in data:
        return jsonify({'error': 'Missing card or marked_numbers'}), 400
    analysis = analyze_card_coverage(data['card'], data['marked_numbers'])
    return jsonify(analysis)

@app.route('/api/game-info', methods=['GET'])
def game_info():
    return jsonify({
        'name': 'Bingo',
        'description': 'Classic 5x5 bingo game with real-time multiplayer',
        'card_size': '5x5',
        'number_range': '1-75',
        'columns': {'B': '1-15', 'I': '16-30', 'N': '31-45', 'G': '46-60', 'O': '61-75'},
        'win_conditions': ['row', 'column', 'diagonal'],
        'max_players': 4
    })

if __name__ == '__main__':
    app.run(host=Config.HOST, port=Config.PORT, debug=Config.DEBUG)
